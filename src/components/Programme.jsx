import { Stories, useDesk } from './Editorial';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { FiArrowUpRight, FiArrowRight, FiArrowLeft, FiSearch, FiMapPin } from 'react-icons/fi';
import {
  booking,
  catalogue,
  detail,
  fetchShows,
  findShow,
  format,
  hour,
  labs,
  month,
  normalize,
  price,
  ticket,
} from '../lib/programma';

const Context = createContext(null);
export const useProgramme = () => useContext(Context);
export function ProgrammeProvider({ children }) {
  const { pathname } = useLocation();
  const active =
    ['/', '/calendario', '/archivio', '/cerca'].includes(pathname) || pathname.startsWith('/spettacoli/');
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const [refresh, setRefresh] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let alive = true;
    const timer = setTimeout(() => controller.abort(), 12000);
    setStatus('loading');
    fetchShows(controller.signal)
      .then((data) => {
        if (alive) {
          setRows(data);
          setNow(Date.now());
          setStatus('ready');
        }
      })
      .catch(() => {
        if (alive) {
          setRows([]);
          setStatus('error');
        }
      })
      .finally(() => clearTimeout(timer));
    return () => {
      alive = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [refresh, active]);
  const lists = useMemo(() => catalogue(rows, now), [rows, now]);
  useEffect(() => {
    const expires = lists.upcoming[0]?.time;
    const check =
      expires &&
      setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(1, expires - Date.now() + 10)));
    return () => clearTimeout(check);
  }, [lists]);
  useEffect(() => {
    if (!active) return;
    const start = Date.now();
    function reload() {
      if (!document.hidden && Date.now() - start > 120000) setRefresh((n) => n + 1);
    }

    document.addEventListener('visibilitychange', reload);
    window.addEventListener('pageshow', reload);
    return () => {
      document.removeEventListener('visibilitychange', reload);
      window.removeEventListener('pageshow', reload);
    };
  }, [refresh, active]);
  return (
    <Context.Provider value={{ ...lists, status, retry: () => setRefresh((n) => n + 1) }}>
      {children}
    </Context.Provider>
  );
}

export function Poster({ show }) {
  const [failed, setFailed] = useState([]);
  const source = [show.image, show.fallback].find((url) => url && !failed.includes(url));
  return (
    <img
      loading="lazy"
      src={source || '/programmazione.png'}
      onError={source ? () => setFailed((previous) => [...previous, source]) : undefined}
      alt={'Locandina di ' + show.title}
    />
  );
}
function Notice() {
  const { status, retry } = useProgramme();
  if (status === 'loading') return <p role="status">Caricamento delle date…</p>;
  return (
    <div className="notice" role="status">
      {status === 'error' ? (
        <>
          <p>Il calendario non è disponibile. Puoi controllare le date in biglietteria.</p>
          <button className="text-link" onClick={retry}>
            Riprova
          </button>{' '}
          <a className="text-link" href={booking}>
            Biglietteria <FiArrowUpRight />
          </a>
        </>
      ) : (
        <>
          <p>Al momento non ci sono nuove date in programma.</p>
          <Link className="text-link" to="/archivio">
            Esplora l’archivio <FiArrowRight />
          </Link>
        </>
      )}
    </div>
  );
}
function Book({ row }) {
  return row.closed ? (
    <span className="closed">Prenotazioni chiuse</span>
  ) : (
    <a
      className="action"
      href={ticket(row.id)}
      aria-label={'Prenota il ' + format(row.time) + ' alle ' + hour(row.time) + ' · ' + row.venue}
    >
      Prenota <FiArrowUpRight />
    </a>
  );
}
export function Upcoming() {
  const { upcoming } = useProgramme();
  const [small, setSmall] = useState(() => matchMedia('(max-width: 760px)').matches);
  useEffect(() => {
    const q = matchMedia('(max-width: 760px)');
    const sync = () => setSmall(q.matches);
    q.addEventListener('change', sync);
    return () => q.removeEventListener('change', sync);
  }, []);
  return (
    <section className="lineup" id="prossimo">
      <div className="wrap section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">In scena</p>
            <h2>Prossimi spettacoli</h2>
          </div>
          <Link className="text-link" to="/calendario">
            Tutti gli spettacoli <FiArrowRight />
          </Link>
        </div>
        {upcoming.length ? (
          <div className="home-shows">
            {upcoming.slice(0, small ? 2 : 3).map((show) => {
              const first = show.future[0];
              return (
                <article className="home-show" key={show.id}>
                  <Link to={detail(show.id)} className="poster">
                    <Poster show={show} />
                  </Link>
                  <div className="show-label">
                    <time>
                      {format(first.time)} · {hour(first.time)}
                    </time>
                    <h3>
                      <Link to={detail(show.id)}>{show.title}</Link>
                    </h3>
                    <p>{first.venue}</p>
                    <div className="actions">
                      <Link to={detail(show.id)} className="text-link">
                        {show.future.length > 1 ? show.future.length + ' date' : 'Scheda'} <FiArrowRight />
                      </Link>
                      <Book row={first} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Notice />
        )}
      </div>
    </section>
  );
}
export function Cards({ items }) {
  return (
    <div className="cards">
      {items.map((show) => (
        <Link className="performance" key={show.id} to={detail(show.id)}>
          <div className="poster">
            <Poster show={show} />
            <span>
              <FiArrowUpRight />
            </span>
          </div>
          <p className="eyebrow">{show.genre}</p>
          <h3>{show.title}</h3>
          <p>
            {show.dates || format(show.time)}
            {show.future.length > 1 &&
              (show.future.length === 2
                ? ' · un’altra data'
                : ' · altre ' + (show.future.length - 1) + ' date')}
          </p>
        </Link>
      ))}
    </div>
  );
}

export function Programme({ archive = false }) {
  const [params] = useSearchParams();
  const { list } = useDesk();
  const { upcoming, archive: past, status } = useProgramme();
  const [query, setQuery] = useState('');
  const [period, setPeriod] = useState('');
  const shows = archive ? past : upcoming;
  const months = [
    ...new Set(
      shows
        .flatMap((s) => s.future.map((d) => d.time))
        .sort((a, b) => a - b)
        .map(month),
    ),
  ];
  useEffect(() => {
    if (period && !months.includes(period)) setPeriod('');
  }, [months, period]);
  const result = shows
    .filter((s) =>
      normalize(
        [
          s.title,
          s.author,
          s.genre,
          s.director,
          s.cast,
          ...[...s.future, ...s.past].map((d) => d.venue),
        ].join(' '),
      ).includes(normalize(query)),
    )
    .map((s) => (!period ? s : { ...s, future: s.future.filter((d) => month(d.time) === period) }))
    .filter((s) => !period || s.future.length)
    .map((s) => (period ? { ...s, time: s.future[0].time, id: s.future[0].id } : s))
    .sort((a, b) => (archive ? b.time - a.time : a.time - b.time));
  const legacy = params.get('spettacolo');
  if (legacy === 'clownerie' || labs.some((l) => l.id === legacy) || params.get('tipo') === 'Laboratori')
    return <Navigate to="/laboratori" replace />;
  if (legacy) return <Navigate to={detail(legacy)} replace />;
  if (params.get('archivio') === '1') return <Navigate to="/archivio" replace />;
  return (
    <div className="wrap section">
      <p className="eyebrow">Sipario Aperto · Pagani</p>
      <h1>
        {archive ? (
          <>
            Archivio <em>spettacoli</em>
          </>
        ) : (
          <>
            In <em>scena</em>
          </>
        )}
      </h1>
      <div className="filters">
        <Link className="text-link" to={archive ? '/calendario' : '/archivio'}>
          {archive ? 'Prossime date' : 'Archivio spettacoli'} <FiArrowRight />
        </Link>
        {!archive && (
          <select aria-label="Filtra per mese" value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="">Tutti i mesi</option>
            {months.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        )}
        <label className="search">
          <FiSearch />
          <input
            type="search"
            aria-label="Cerca uno spettacolo"
            placeholder="Titolo, artista o teatro"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      {((!archive && !shows.length) || (archive && status === 'error')) && <Notice />}
      {archive && <Stories kind="production" query={query} embedded />}
      {result.length ? (
        <Cards items={result} />
      ) : (
        !!shows.length &&
        !(
          archive &&
          list('production').some((i) =>
            normalize([i.title, i.body, i.author, i.cast].join(' ')).includes(normalize(query)),
          )
        ) && (
          <div className="notice">
            Nessun titolo trovato.{' '}
            <button
              className="text-link"
              onClick={() => {
                setPeriod('');
                setQuery('');
              }}
            >
              Cancella filtri
            </button>
          </div>
        )
      )}
    </div>
  );
}

export function ShowPage() {
  const { id } = useParams();
  const data = useProgramme(),
    show = findShow(data, id);
  const selected = show?.future.find((d) => d.id === id) || show?.future[0];
  const archived = !selected;
  useEffect(() => {
    if (!show) return;
    const title = show.title + ' | Sipario Aperto';
    document.title = title;
    for (const key of ['og:title', 'twitter:title'])
      document.querySelector('[name="' + key + '"],[property="' + key + '"]')?.setAttribute('content', title);
    const description = selected?.description || show.description;
    if (description)
      for (const key of ['description', 'og:description', 'twitter:description']) {
        document
          .querySelector('[name="' + key + '"],[property="' + key + '"]')
          ?.setAttribute('content', description.slice(0, 160));
      }
  }, [show, id, selected]);
  if (!show)
    return (
      <div className="section wrap">
        {data.status !== 'ready' ? (
          <Notice />
        ) : (
          <>
            <h1>Scheda non disponibile</h1>
            <Link className="text-link" to="/calendario">
              Vedi gli spettacoli <FiArrowRight />
            </Link>
          </>
        )}
      </div>
    );
  const dates = show.future;
  return (
    <article className="wrap section">
      <Link className="text-link" to={archived ? '/archivio' : '/calendario'}>
        <FiArrowLeft />
        {archived ? 'Archivio' : 'Tutti gli spettacoli'}
      </Link>
      <div className="show-info">
        <div className="sheet">
          <Poster key={id} show={{ ...show, image: selected?.image || show.image }} />
        </div>
        <div>
          <p className="eyebrow">
            {archived ? 'Archivio · ' : ''}
            {show.genre}
          </p>
          <h1>{show.title}</h1>
          {selected && (
            <>
              <a href="#date" className="action">
                Date e biglietti <FiArrowRight />
              </a>
              <p className="selected-date">
                {format(selected.time)} · ore {hour(selected.time)} · {selected.venue}
              </p>
            </>
          )}
          <p className="synopsis">{selected?.description || show.description}</p>
          <dl>
            {[
              ['Autore', show.author],
              ['Compagnia', show.company],
              ['Regia', selected?.director || show.director],
              ['In scena', selected?.cast || show.cast],
            ].map(
              ([k, v]) =>
                v && (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ),
            )}
          </dl>
          {archived && <p>{show.dates || show.past.map((d) => format(d.time)).join(' · ')}</p>}
          <Link className="text-link" to={'/contatti?interesse=' + encodeURIComponent(show.title)}>
            Chiedi informazioni <FiArrowUpRight />
          </Link>
        </div>
      </div>
      {!archived && (
        <section id="date">
          <h2>
            Date e <em>biglietti</em>
          </h2>
          <p>Seleziona una replica per verificare i posti disponibili in biglietteria.</p>
          {dates.map((d) => (
            <div key={d.id} className={'replica ' + (id === d.id ? 'chosen' : '')}>
              <time dateTime={new Date(d.time).toISOString()}>
                {format(d.time, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
                {hour(d.time)}
              </time>
              <span>
                <FiMapPin /> {d.venue}
              </span>
              <b>{d.cents && price(d.cents)}</b>
              <Book row={d} />
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
