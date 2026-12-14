import { DeskProvider, Cover, Article, Stories, Tour, Gallery } from './components/Editorial';

import { useEffect, useRef, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Modal } from 'react-bootstrap';
import { MotionConfig, motion } from 'framer-motion';
import { FiArrowUpRight as Arrow, FiPlay, FiPause, FiVolume2, FiSearch } from 'react-icons/fi';
import { getUploadsPlaylistId, getAllPlaylistVideos, CHANNEL_URL } from './data/videos';
import Privacy from './Privacy';
import YouTubePlayer from './components/YouTubePlayer';
import ContactExperience from './components/ContactExperience';
import './identity.css';
import { readConsent as loadConsent, writeConsent } from './lib/preferences';
import { ProgrammeProvider, Programme, ShowPage } from './components/Programme';
import { Header, Footer, Home, Company, Theatre, Search, Labs } from './components/Theatre';
function Button({ to, children, outline = false, ...rest }) {
  return (
    <Link className={`action ${outline ? 'outline' : ''}`} to={to} {...rest}>
      {children}
      <Arrow />
    </Link>
  );
}
function Label({ children }) {
  return <p className="eyebrow">{children}</p>;
}
function PageIntro({ label, title, children }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="page-intro wrap"
    >
      <Label>{label}</Label>
      <h1>{title}</h1>
      {children && <p className="intro-copy">{children}</p>}
    </motion.header>
  );
}
function Videos({ consent, allowVideo }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('idle');
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('tutti');
  const [current, setCurrent] = useState(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!consent.youtube) {
      setItems([]);
      setCurrent(null);
      setQuery('');
      setTag('tutti');
      setStatus('idle');
      return;
    }
    let alive = true;
    setStatus('loading');
    (async () => {
      try {
        if (!import.meta.env.VITE_YOUTUBE_API_KEY) throw Error('missing');
        const id = await getUploadsPlaylistId();
        const data = await getAllPlaylistVideos(id);
        if (alive) {
          setItems(data);
          setStatus('ready');
        }
      } catch {
        if (alive) setStatus('error');
      }
    })();
    return () => {
      alive = false;
    };
  }, [consent.youtube, retry]);
  const filtered = items.filter(
    (v) =>
      (tag === 'tutti' || v.tags.includes(tag)) &&
      `${v.title} ${v.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  const tags = ['tutti', ...new Set(items.flatMap((v) => v.tags))];

  return (
    <>
      <PageIntro label="La scena continua" title={<>Video</>}>
        Spettacoli, trailer e frammenti dal nostro canale YouTube.
      </PageIntro>
      <section className="wrap section compact">
        {!consent.youtube ? (
          <div className="video-consent">
            <img src="/video.png" alt="" />
            <div>
              <FiPlay className="large-icon" />
              <h2>Il canale YouTube</h2>
              <p>
                Per caricare i video, consenti i contenuti di YouTube. La scelta può essere modificata dalle
                preferenze nel footer.
              </p>
              <button className="action" onClick={allowVideo}>
                Consenti YouTube <FiPlay />
              </button>
              <a href={CHANNEL_URL} target="_blank" rel="noreferrer" className="text-link">
                Oppure visita il canale <Arrow />
              </a>
            </div>
          </div>
        ) : (
          <>
            {status === 'ready' && (
              <p className="video-count" role="status">
                {filtered.length} di {items.length} video del canale
              </p>
            )}
            <div className="filters">
              <div className="filter-tabs">
                {tags.map((t) => (
                  <button
                    key={t}
                    aria-pressed={tag === t}
                    className={tag === t ? 'selected' : ''}
                    onClick={() => setTag(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <label className="search">
                <FiSearch />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Cerca un video"
                  placeholder="Cerca un video…"
                />
              </label>
            </div>
            {status === 'loading' && <p role="status">Si accendono le luci… Caricamento dei video.</p>}
            {status === 'error' && (
              <div className="empty" role="status">
                <h2>Il canale ti aspetta.</h2>
                <p>
                  Al momento non riusciamo a caricare i video qui. Puoi guardarli direttamente su YouTube.
                </p>
                <a className="action" href={CHANNEL_URL} target="_blank" rel="noreferrer">
                  Apri YouTube <Arrow />
                </a>
                <button className="text-link" onClick={() => setRetry(retry + 1)}>
                  Riprova
                </button>
              </div>
            )}
            <div className="show-grid video-grid">
              {filtered.map((v) => (
                <article key={v.id}>
                  <button
                    className="video-thumb"
                    onClick={() => {
                      window.dispatchEvent(new Event('sipario:video'));
                      setCurrent(v);
                    }}
                    aria-label={`Riproduci ${v.title}`}
                  >
                    <img
                      src={v.cover.startsWith('http') || v.cover.startsWith('/') ? v.cover : '/' + v.cover}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/covers/fallback.jpg';
                      }}
                    />
                    <span>
                      <FiPlay />
                    </span>
                  </button>
                  <h3>{v.title}</h3>
                  <details>
                    <summary>Leggi la descrizione</summary>
                    <p>{v.description || 'Guarda il video sul canale di Sipario Aperto.'}</p>
                  </details>
                </article>
              ))}
            </div>
            {status === 'ready' && !filtered.length && (
              <p role="status">Nessun video trovato. Prova a modificare la ricerca.</p>
            )}
          </>
        )}
        <Stories kind="video" embedded />
        <a className="text-link channel-link" href={CHANNEL_URL} target="_blank" rel="noreferrer">
          Tutti i video su YouTube <Arrow />
        </a>
      </section>
      <Modal
        show={!!current && consent.youtube}
        onHide={() => setCurrent(null)}
        centered
        size="xl"
        aria-labelledby="video-title"
      >
        <Modal.Header closeButton closeLabel="Chiudi" closeVariant="white">
          <Modal.Title id="video-title">{current?.title}</Modal.Title>
        </Modal.Header>
        <Modal.Body>{current && consent.youtube && <YouTubePlayer video={current} />}</Modal.Body>
      </Modal>
    </>
  );
}
function Thanks() {
  const location = useLocation();
  return (
    <section className="wrap empty thanks">
      <Label>Sipario Aperto</Label>
      <h1>{location.state?.sent ? 'Messaggio ricevuto.' : 'Restiamo in contatto.'}</h1>
      <p>
        {location.state?.sent
          ? 'Grazie per averci scritto. La compagnia ti risponderà al più presto.'
          : 'Per informazioni su spettacoli e laboratori, scrivi alla compagnia.'}
      </p>
      <Button to={location.state?.sent ? '/' : '/contatti'}>
        {location.state?.sent ? 'Torna a casa' : 'Contattaci'}
      </Button>
    </section>
  );
}
const tracks = [
  ['theme', 'Idea 10'],
  ['cinema', 'Cinema Paradiso'],
  ['califfa', 'La Califfa'],
  ['divenire', 'Divenire'],
  ['giorni', 'I Giorni'],
  ['icarus', 'Icarus'],
  ['ode', 'Ode al Pomodoro'],
  ['valzer', 'Valzer d’Autunno'],
];
function Sound() {
  const ref = useRef();
  const box = useRef(null);
  const control = useRef(null);
  const { pathname } = useLocation();
  const [volume, setVolume] = useState(0.5);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        control.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  useEffect(() => {
    const stop = () => ref.current?.pause();
    window.addEventListener('sipario:video', stop);
    if (ref.current) ref.current.volume = 0.5;
    return () => window.removeEventListener('sipario:video', stop);
  }, []);
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    if (playing)
      ref.current.play().catch(() => {
        setPlaying(false);
        setError('Audio non disponibile.');
      });
  }, [track]);
  async function toggle() {
    if (playing) {
      ref.current.pause();
      setPlaying(false);
    } else {
      try {
        await ref.current.play();
        setPlaying(true);
        setError('');
      } catch {
        setError('Audio non disponibile.');
      }
    }
  }
  return (
    <div ref={box} className="sound">
      <audio
        ref={ref}
        src={`/music/${tracks[track][0]}.mp3`}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setTrack((track + 1) % tracks.length)}
        onError={() => {
          setPlaying(false);
          setError('Audio non disponibile.');
        }}
      />
      <button
        ref={control}
        type="button"
        className="sound-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <FiVolume2 /> Atmosfera
      </button>
      {open && (
        <div className="sound-panel">
          <label>
            La colonna sonora
            <select value={track} onChange={(e) => setTrack(Number(e.target.value))}>
              {tracks.map(([id, title], i) => (
                <option key={id} value={i}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <button onClick={toggle}>
            {playing ? <FiPause /> : <FiPlay />}
            {playing ? 'Pausa' : 'Ascolta'}
          </button>
          <label>
            Volume
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => {
                ref.current.volume = Number(e.target.value);
                setVolume(ref.current.volume);
              }}
            />
          </label>
          {error && <p role="status">{error}</p>}
        </div>
      )}
    </div>
  );
}
function readConsent() {
  try {
    return loadConsent(window.localStorage);
  } catch {
    return null;
  }
}

const pages = {
  '/': [
    'Sipario Aperto | Teatro La Locandina, Pagani',
    'Spettacoli, laboratori e teatro napoletano a Pagani. Scopri il gruppo teatrale Sipario Aperto e prenota in biglietteria.',
  ],
  '/notizie': ['Notizie', 'Novità dal gruppo teatrale Sipario Aperto.'],
  '/rassegna-stampa': ['Rassegna stampa', 'Articoli, interviste e recensioni di Sipario Aperto.'],
  '/dietro-il-sipario': ['Dietro il sipario', 'Una visita alla Locandina.'],
  '/chi-siamo': ['La compagnia', 'Il gruppo teatrale Sipario Aperto, diretto da Carmine De Pascale.'],
  '/storia': ['Storia', 'Dal 1979 a Pagani, la storia di Sipario Aperto.'],
  '/staff': ['I volti della compagnia', 'Le persone di Sipario Aperto, sul palco e dietro le quinte.'],
  '/calendario': ['In scena', 'Prossimi spettacoli a Pagani. Scegli la tua replica e prenota i posti.'],
  '/archivio': ['Archivio spettacoli', 'Spettacoli e ospiti delle passate stagioni di Sipario Aperto.'],
  '/laboratori': [
    'Laboratori',
    'Laboratorio annuale sull’arte dell’attore con Carmine De Pascale al Teatro La Locandina.',
  ],
  '/galleria': ['Galleria', 'Galleria di Sipario Aperto.'],
  '/teatro': ['Teatro La Locandina', 'Indicazioni e informazioni per venire a teatro a Pagani.'],
  '/video': ['Video', 'Guarda spettacoli e trailer sul canale della compagnia.'],
  '/contatti': ['Contatti', 'Scrivici per informazioni sugli spettacoli, laboratori e collaborazioni.'],
  '/privacy': ['Privacy e cookie', 'Trattamento dei dati e preferenze YouTube.'],
  '/grazie': ['Grazie', 'Grazie per aver contattato Sipario Aperto.'],
  '/cerca': ['Cerca nel sito', 'Cerca spettacoli, persone e pagine.'],
};
function RouteEffects() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (pathname !== '/cerca') document.getElementById('contenuto')?.focus({ preventScroll: true });
    if (hash) {
      requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
      return;
    } else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  useEffect(() => {
    const detail = /^\/(spettacoli|notizie|stampa|filmati|album|sezioni|produzioni)\//.test(pathname);
    const [label, description] =
      pages[pathname] ||
      (detail
        ? ['Spettacolo', 'Scheda e date dello spettacolo.']
        : ['Pagina non trovata', 'Pagina non disponibile.']);
    const title = pathname === '/' ? label : label + ' | Sipario Aperto';
    document.title = title;
    const url = 'https://teatrolalocandina.it' + pathname;
    const robots =
      ['/grazie', '/cerca'].includes(pathname) || (!detail && !pages[pathname])
        ? 'noindex,follow'
        : 'index,follow';
    for (const [key, value] of Object.entries({
      description,
      robots,
      'og:title': title,
      'og:description': description,
      'twitter:title': title,
      'twitter:description': description,
      'og:url': url,
    })) {
      document
        .querySelector('meta[name="' + key + '"],meta[property="' + key + '"]')
        ?.setAttribute('content', value);
    }
    document.querySelector('link[rel=canonical]').href = url;
  }, [pathname]);
  return null;
}
export default function App() {
  const [consent, setConsent] = useState(
    () =>
      readConsent() || {
        necessary: true,
        youtube: false,
      },
  );
  const [preferences, setPreferences] = useState(false);
  function save(youtube) {
    let value = {
      necessary: true,
      youtube: youtube === true,
    };
    try {
      value = writeConsent(window.localStorage, youtube);
    } catch {}
    setConsent(value);
    setPreferences(false);
  }

  return (
    <MotionConfig reducedMotion="user">
      <DeskProvider>
        <ProgrammeProvider>
          <a className="skip-link" href="#contenuto">
            Salta al contenuto
          </a>
          <Header />
          <RouteEffects />
          <main id="contenuto" tabIndex={-1}>
            <Cover />
            <Routes>
              <Route path="/notizie" element={<Stories kind="news" />} />
              <Route path="/rassegna-stampa" element={<Stories kind="press" />} />
              <Route path="/dietro-il-sipario" element={<Tour />} />
              {['notizie', 'stampa', 'album', 'sezioni', 'filmati', 'produzioni'].map((path) => (
                <Route key={path} path={'/' + path + '/:slug'} element={<Article />} />
              ))}
              <Route path="/" element={<Home />} />
              <Route path="/calendario" element={<Programme />} />
              <Route path="/archivio" element={<Programme key="archivio" archive />} />
              <Route path="/spettacoli/:id" element={<ShowPage />} />
              <Route path="/laboratori" element={<Labs />} />
              <Route path="/chi-siamo" element={<Company />} />
              <Route path="/storia" element={<Company page="storia" />} />
              <Route path="/staff" element={<Company page="staff" />} />
              <Route path="/teatro" element={<Theatre />} />
              <Route path="/galleria" element={<Gallery />} />
              <Route path="/cerca" element={<Search />} />
              <Route path="/contatti" element={<ContactExperience />} />
              <Route path="/video" element={<Videos consent={consent} allowVideo={() => save(true)} />} />
              <Route
                path="/privacy"
                element={
                  <div className="legacy-privacy">
                    <Privacy />
                  </div>
                }
              />
              <Route path="/grazie" element={<Thanks />} />
              <Route
                path="*"
                element={
                  <section className="wrap section">
                    <Label>404</Label>
                    <h1>Pagina non trovata</h1>
                    <Button to="/">Torna alla home</Button>
                  </section>
                }
              />
            </Routes>
          </main>
          <Footer preferences={() => setPreferences(true)}>
            <Sound />
          </Footer>
          {preferences && (
            <aside className="cookie-banner" aria-label="Preferenze cookie">
              <div>
                <strong>Preferenze video</strong>
                <p>
                  YouTube è {consent.youtube ? 'attivo' : 'disattivato'}. Salviamo la scelta su questo
                  dispositivo.{' '}
                  <Link to="/privacy" onClick={() => setPreferences(false)}>
                    Informativa
                  </Link>
                </p>
              </div>
              <button className="action outline" onClick={() => save(false)}>
                Solo necessari
              </button>
              <button className="action" onClick={() => save(true)}>
                Consenti YouTube
              </button>
            </aside>
          )}
        </ProgrammeProvider>
      </DeskProvider>
    </MotionConfig>
  );
}
