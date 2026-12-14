import { seasonShows, BOOKING_URL } from '../data/season.js';
import { events } from '../data/events.js';

const project = import.meta.env?.VITE_FIREBASE_PROJECT_ID || 'sipario-aperto-online';
const endpoint =
  'https://firestore.googleapis.com/v1/projects/' +
  encodeURIComponent(project) +
  '/databases/(default)/documents:runQuery';
export const booking = (import.meta.env?.VITE_BOOKING_URL || BOOKING_URL).replace(/\/+$/, '');
export const ticket = (id) => booking + '/prenota?show=' + encodeURIComponent(id);
export const detail = (id) => '/spettacoli/' + encodeURIComponent(id);
export const format = (time, options = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...options }).format(time);
export const hour = (time) => format(time, { hour: '2-digit', minute: '2-digit' });
export const month = (time) => format(time, { month: 'long', year: 'numeric' });
export const price = (cents) => (cents / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
export const normalize = (text) =>
  String(text || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim();

// I titoli editoriali servono solo per completare crediti e immagini e risolvere i vecchi URL.
const editorial = new Map(seasonShows.map((s) => [normalize(s.title), s]));
editorial.set(
  'lu curaggio de nu pompiere napoletano',
  seasonShows.find((s) => s.id === 'lu-curaggio'),
);
editorial.set(
  'daydreaming my beloved father giovanni',
  seasonShows.find((s) => s.id === 'daydreaming'),
);
const fields = [
  'titolo',
  'data',
  'attivo',
  'prenotazioniChiuse',
  'luogo',
  'prezzoBase',
  'descrizione',
  'regista',
  'attori',
  'genere',
  'locandinaUrl',
];

export function readShow(doc) {
  const f = doc?.fields || {};
  const string = (key) => f[key]?.stringValue?.trim() || '';
  const time = Date.parse(f.data?.timestampValue || string('data'));
  const id = doc?.name?.split('/').pop();
  const raw = string('titolo');
  if (!id || !raw || !Number.isFinite(time) || f.attivo?.booleanValue === false) return null;
  const title = raw.replace(/\s*\((?:Teatro\s+)?Auditorium[^)]*\)\s*$/i, '').trim() || raw;
  const image = string('locandinaUrl');
  const cents = Number(f.prezzoBase?.integerValue ?? f.prezzoBase?.doubleValue);
  const venue = string('luogo');
  return {
    id,
    time,
    title,
    closed: f.prenotazioniChiuse?.booleanValue === true,
    venue: /^auditorium s\.alfonso$/i.test(venue)
      ? 'Auditorium Sant’Alfonso'
      : venue || (/auditorium/i.test(raw) ? 'Auditorium' : 'Teatro La Locandina'),
    cents: Number.isSafeInteger(cents) && cents > 0 ? cents : null,
    description: string('descrizione'),
    director: string('regista'),
    genre: string('genere'),
    cast:
      string('attori') ||
      f.attori?.arrayValue?.values
        ?.map((a) => a.stringValue)
        .filter(Boolean)
        .join(', '),
    image: /^(https:\/\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(image) ? image : '',
  };
}

export async function fetchShows(signal, fetcher = fetch) {
  const structuredQuery = {
    from: [{ collectionId: 'spettacoli' }],
    select: { fields: fields.map((fieldPath) => ({ fieldPath })) },
    orderBy: [{ field: { fieldPath: 'data' }, direction: 'ASCENDING' }],
  };
  const response = await fetcher(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery }),
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw Error('Calendario non disponibile');
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.some((row) => row.error)) throw Error('Risposta non valida');
  return rows.map((row) => readShow(row.document)).filter(Boolean);
}

export const labs = [
  { id: 'laboratorio-teatrale', title: 'L’arte dell’attore', author: 'Carmine De Pascale' },
];
const history = events
  .filter((e) => e.type !== 'Laboratori')
  .map((e) => ({ ...e, genre: e.type, future: [], past: [], time: Date.parse(e.end) }));
export function catalogue(rows, now = Date.now()) {
  const groups = new Map();
  for (const row of [...rows].sort((a, b) => a.time - b.time)) {
    const key = normalize(row.title) || row.id;
    const editorialShow = editorial.get(key);
    const groupKey = editorialShow?.id || key;
    if (!groups.has(groupKey)) groups.set(groupKey, { extra: editorialShow, future: [], past: [] });
    groups.get(groupKey)[row.time > now ? 'future' : 'past'].push(row);
  }
  const upcoming = [],
    archive = [...history];
  for (const { extra, future, past } of groups.values()) {
    const dates = [...future, ...past.slice().reverse()];
    const first = dates[0];
    const value = (k) => dates.find((r) => r[k])?.[k];
    const displayTitles = {
      'daydreaming my beloved father giovanni': 'Daydreaming · My Beloved Father Giovanni',
      'noi i taranto': 'Noi… i Taranto',
      barbone: 'Barbone!!',
    };
    const title =
      displayTitles[normalize(first.title)] ||
      (first.title === first.title.toUpperCase()
        ? first.title[0] + first.title.slice(1).toLocaleLowerCase('it')
        : first.title);
    const show = {
      id: first.id,
      legacy: extra?.id,
      time: first.time,
      title,
      past,
      future,
      genre: value('genre') || extra?.genre || 'Spettacolo',
      image: value('image') || extra?.image,
      fallback: extra?.image,
      description: value('description') || extra?.description,
      director: value('director') || extra?.director,
      cast: value('cast'),
      author: extra?.author,
      company: extra?.company,
    };
    (future.length ? upcoming : archive).push(show);
  }
  upcoming.sort((a, b) => a.time - b.time);
  archive.sort((a, b) => b.time - a.time);
  return { upcoming, archive };
}

export function findShow({ upcoming, archive }, id) {
  const all = [...upcoming, ...archive];
  return (
    all.find((s) => [...s.future, ...s.past].some((row) => row.id === id)) ||
    all.find((s) => s.id === id || s.legacy === id)
  );
}
