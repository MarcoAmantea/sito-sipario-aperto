import test from 'node:test';
import assert from 'node:assert/strict';
import {
  catalogue,
  fetchShows,
  readShow,
  ticket,
  detail,
  findShow,
  hour,
  price,
} from '../src/lib/programma.js';

const now = Date.parse('2026-12-14T20:00:00Z');
function doc(id, title, time, more = {}) {
  return {
    name: 'spettacoli/' + id,
    fields: { titolo: { stringValue: title }, data: { timestampValue: time }, ...more },
  };
}
const first = doc(
  'a',
  'LU CURAGGIO DE NU POMPIERE NAPOLETANO (Teatro Auditorium Sant’Alfonso)',
  '2026-12-26T19:00:00Z',
  { prezzoBase: { integerValue: '1050' } },
);
const second = doc('b', 'Lu curaggio de nu pompiere napoletano', '2027-01-08T19:45:00Z', {
  prenotazioniChiuse: { booleanValue: true },
});
test('Live schedule is authoritative, inactive or malformed documents are ignored', () => {
  assert.equal(catalogue([], now).upcoming.length, 0);
  assert.equal(readShow(doc('no', 'Non visibile', '2027-02-01', { attivo: { booleanValue: false } })), null);
  assert.equal(readShow(doc('bad', 'Errore', '?')), null);
  assert.equal(readShow({}), null);
});
test('Two venues stay distinct and every performance ID resolves to its own booking', () => {
  const data = catalogue([second, first].map(readShow), now);
  assert.equal(data.upcoming.length, 1);
  const show = findShow(data, 'lu-curaggio');
  assert.equal(findShow(data, 'b'), show);
  assert.deepEqual(
    show.future.map((d) => [d.id, d.venue, d.closed]),
    [
      ['a', 'Auditorium', false],
      ['b', 'Teatro La Locandina', true],
    ],
  );
  assert.equal(hour(show.future[0].time), '20:00');
  assert.equal(hour(Date.parse('2027-06-02T18:30Z')), '20:30');
  assert.match(price(show.future[0].cents), /10,50/);
  assert.equal(ticket('a &b'), 'https://booking.teatrolalocandina.it/prenota?show=a%20%26b');
  assert.equal(detail('a &b'), '/spettacoli/a%20%26b');
});
test('Expiry promotes the next performance, then the group moves to the archive', () => {
  const rows = [first, second].map(readShow);
  const rollover = catalogue(rows, rows[0].time);
  assert.equal(rollover.upcoming[0].id, 'b');
  assert.equal(findShow(rollover, 'a').future.length, 1);
  const end = catalogue(rows, rows[1].time);
  assert.equal(end.upcoming.length, 0);
  assert.equal(findShow(end, 'a').past.length, 2);
});
test('New shows need no local data, and malicious poster schemes are ignored', () => {
  const data = catalogue(
    [
      readShow(
        doc('new', 'Domani', '2027-02-01T18:00Z', {
          locandinaUrl: { stringValue: 'javascript:void(0)' },
          attori: { arrayValue: { values: [{ stringValue: 'Ada' }] } },
        }),
      ),
    ],
    now,
  );
  assert.equal(data.upcoming[0].title, 'Domani');
  assert.equal(data.upcoming[0].cast, 'Ada');
  assert.equal(data.upcoming[0].image, undefined);
});
test('Only public show fields are requested and failures differ from an empty programme', async () => {
  const result = await fetchShows(null, async (url, options) => {
    const query = JSON.parse(options.body).structuredQuery;
    assert.deepEqual(query.from, [{ collectionId: 'spettacoli' }]);
    assert(!options.body.includes('prenotazioni"'));
    return Response.json([{ document: first }]);
  });
  assert.equal(result.length, 1);
  assert.deepEqual(await fetchShows(null, async () => Response.json([{ readTime: '...' }])), []);
  await assert.rejects(fetchShows(null, async () => new Response('', { status: 403 })));
  await assert.rejects(fetchShows(null, async () => Response.json({ error: 'failed' })));
});
