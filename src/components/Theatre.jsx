import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { NewsHome, DeskImage, Guides, useDesk, articleUrl } from './Editorial';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom';
import {
  FiArrowUpRight,
  FiArrowUp,
  FiEdit3,
  FiArrowRight,
  FiPlay,
  FiPause,
  FiMaximize,
  FiVolume2,
  FiVolumeX,
  FiMenu,
  FiX,
  FiChevronDown,
  FiSearch,
  FiPlus,
  FiMapPin,
  FiArrowDown,
} from 'react-icons/fi';
import { FaInstagram, FaYoutube, FaFacebookF } from 'react-icons/fa';
import { LuTicket } from 'react-icons/lu';

import { CHANNEL_URL } from '../data/videos';
import { booking, detail, labs, normalize } from '../lib/programma';
import { Upcoming, useProgramme } from './Programme';

const pages = [
  ['/', 'Home'],
  ['/calendario', 'Spettacoli'],
  ['/laboratori', 'Laboratori'],
  ['/chi-siamo', 'La compagnia'],
  ['/storia', 'Storia'],
  ['/staff', 'I volti della compagnia'],
  ['/archivio', 'Archivio spettacoli'],
  ['/galleria', 'Galleria'],
  ['/video', 'Video'],
  ['/teatro', 'Teatro La Locandina'],
  ['/contatti', 'Contatti'],
  ['/notizie', 'Notizie'],
  ['/rassegna-stampa', 'Rassegna stampa'],
];
const menu = [0, 1, 2, ['Compagnia', 3, 4, 5, 6], ['Esplora', 11, 12, 8, 7, 9], 10];
const maps = 'https://maps.google.com/?q=Via+Tommaso+Cauciello+18,+Pagani+SA';

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Sipario Aperto, home">
      <img src="/logo-sipario.jpg" alt="Sipario Aperto" width="92" height="92" />
    </Link>
  );
}

export function Header() {
  const { list } = useDesk();
  const { scrollYProgress } = useScroll();
  const extra = list('section').filter((i) => i.menu);
  const [open, setOpen] = useState(false),
    [drop, setDrop] = useState('');
  const header = useRef(null),
    toggle = useRef(null);
  const { pathname, search } = useLocation();
  function close() {
    setOpen(false);
    setDrop('');
  }
  useEffect(close, [pathname, search]);
  useEffect(() => {
    function outside(e) {
      if (!header.current?.contains(e.target)) close();
    }
    function escape(e) {
      if (e.key === 'Escape') {
        if (drop) {
          header.current.querySelector('.dropdown button[aria-expanded=true]')?.focus();
          setDrop('');
        } else if (open) {
          close();
          toggle.current?.focus();
        }
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [drop, open]);
  function item(index) {
    const [url, label] = pages[index];
    return (
      <NavLink key={url} to={url} onClick={close}>
        {label}
      </NavLink>
    );
  }
  return (
    <header className="mast" ref={header}>
      <motion.div className="reading" style={{ scaleX: scrollYProgress }} />
      <div className="wrap">
        <Brand />
        <nav id="nav" className={open ? 'visible' : ''} aria-label="Principale">
          {menu.map((entry) => {
            if (!Array.isArray(entry)) return item(entry);
            const [name, ...links] = entry;
            return (
              <div className="dropdown" key={name}>
                <button
                  aria-expanded={drop === name}
                  className={links.some((i) => pages[i][0] === pathname) ? 'active' : ''}
                  onClick={() => setDrop(drop === name ? '' : name)}
                >
                  {name}
                  <FiChevronDown />
                </button>
                {drop === name && (
                  <div>
                    {links.map(item)}
                    {name === 'Esplora' &&
                      extra.map((i) => (
                        <NavLink key={i.id} to={articleUrl(i)} onClick={close}>
                          {i.title}
                        </NavLink>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="tools">
          <Link to="/cerca" aria-label="Cerca nel sito">
            <FiSearch />
          </Link>
          {pathname === '/contatti' ? (
            <a className="action" href="#scrivi">
              Scrivici <FiArrowDown />
            </a>
          ) : (
            <a className="action" href={booking}>
              <LuTicket /> Biglietteria
            </a>
          )}
          <button
            id="toggle"
            ref={toggle}
            aria-controls="nav"
            aria-expanded={open}
            aria-label={open ? 'Chiudi menu' : 'Apri menu'}
            onClick={() => (open ? close() : setOpen(true))}
          >
            {open ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Curtain() {
  const [show, setShow] = useState(() => {
    try {
      return (
        !sessionStorage.getItem('sipario:apertura') && !matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!show) return;
    try {
      sessionStorage.setItem('sipario:apertura', '1');
    } catch {}
    const timer = setTimeout(() => setShow(false), 1350);
    return () => clearTimeout(timer);
  }, [show]);
  return show ? (
    <button className="curtain" aria-label="Salta apertura" onClick={() => setShow(false)}>
      <i />
      <i />
      <img src="/logo-sipario.jpg" alt="" />
    </button>
  ) : null;
}
function Hero() {
  const film = useRef(null),
    stage = useRef(null),
    progress = useRef(null);
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(false),
    [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end start'] });
  const offset = useTransform(scrollYProgress, [0, 1], ['0%', '15%']);
  const fade = useTransform(scrollYProgress, [0, 0.82], [1, 0.12]);
  useEffect(() => {
    const video = film.current;
    let resume = !reduce,
      inView = true;
    function pause() {
      resume = !video.paused;
      video.pause();
    }
    function start() {
      if (resume && !document.hidden && inView) video.play().catch(() => {});
    }
    function visibility() {
      if (document.hidden && !video.paused) pause();
      else if (!document.hidden) start();
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) start();
      else if (!video.paused) pause();
    });
    const full = () => {
      video.controls = document.fullscreenElement === video;
    };
    document.addEventListener('fullscreenchange', full);
    observer.observe(video);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('fullscreenchange', full);
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [reduce]);
  function toggle() {
    const el = film.current;
    if (el.paused) el.play().catch(() => setFailed(true));
    else el.pause();
  }
  function sound() {
    const el = film.current;
    el.muted = !el.muted;
    setMuted(el.muted);
    if (!el.muted) window.dispatchEvent(new Event('sipario:video'));
  }
  function full() {
    const v = film.current;
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {});
    else v.webkitEnterFullscreen?.();
  }
  return (
    <section ref={stage} className="cinematic">
      <motion.div className="film" style={{ y: reduce ? 0 : offset }}>
        <video
          ref={film}
          src="/hero.mp4"
          poster="/hero-img.png"
          autoPlay={!reduce}
          muted={muted}
          loop
          playsInline
          preload={reduce ? 'none' : 'auto'}
          aria-label="Sipario Aperto in teatro"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            if (progress.current && el.duration)
              progress.current.style.transform = 'scaleX(' + el.currentTime / el.duration + ')';
          }}
        />
      </motion.div>
      <div className="wrap cinema-inside">
        <motion.div className="headline" style={{ opacity: reduce ? 1 : fade }}>
          <p className="eyebrow">Teatro La Locandina · Pagani</p>
          <h1>
            <span>Sipario</span>{' '}
            <span>
              Aperto
              <svg viewBox="0 0 310 23" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M3 19 Q129 -4 306 7 Q204 7 120 18"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="5"
                  pathLength="1"
                />
              </svg>
            </span>
          </h1>
          <p className="lead-text">Dal 1979 portiamo in scena la tradizione teatrale napoletana.</p>
          <div className="actions">
            <Link to="/calendario" className="action">
              Scopri gli spettacoli <FiArrowRight />
            </Link>
            <Link to="/chi-siamo" className="action outline">
              La compagnia <FiArrowUpRight />
            </Link>
          </div>
        </motion.div>
        <div className="movie-bottom">
          <a href="#prossimo" aria-label="Vai ai prossimi spettacoli">
            <FiArrowDown />
            <span>Scorri</span>
          </a>
          {!failed && (
            <div className="movie-controls">
              <button onClick={toggle} aria-label={playing ? 'Pausa video' : 'Riproduci video'}>
                {playing ? <FiPause /> : <FiPlay />}
              </button>
              <span>
                <i ref={progress} />
              </span>
              <button aria-label={muted ? 'Attiva audio video' : 'Disattiva audio video'} onClick={sound}>
                {muted ? <FiVolumeX /> : <FiVolume2 />}
              </button>
              <button onClick={full} aria-label="Video a schermo intero">
                <FiMaximize />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
export function Home() {
  return (
    <>
      <Curtain />
      <Hero />
      <Upcoming />
      <NewsHome />
      <section className="wrap section paths">
        <p className="eyebrow">Sipario Aperto</p>
        <h2>Oltre la scena</h2>
        <div className="explore">
          {[
            [3, '/compagnia.jpg'],
            [2, '/programmazione.png'],
            [8, '/video.png'],
          ].map(([n, src]) => (
            <Link key={n} to={pages[n][0]}>
              <img src={src} loading="lazy" alt="" />
              <h3>
                {pages[n][1]}
                <FiArrowUpRight />
              </h3>
            </Link>
          ))}
        </div>
      </section>
      <Venue />
    </>
  );
}
function Venue() {
  return (
    <section className="venue">
      <div className="wrap section">
        <p className="eyebrow">Vieni a trovarci</p>
        <h2>
          Teatro <em>La Locandina</em>
        </h2>
        <p>Via Tommaso Cauciello 18 · Pagani (SA)</p>
        <div className="actions">
          <a href={maps} className="action">
            <FiMapPin /> Indicazioni stradali
          </a>
          <Link className="text-link" to="/contatti">
            Contatti <FiArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
export function Company({ page }) {
  const staff = useDesk().list('staff');
  return (
    <div className="wrap section">
      <p className="eyebrow">Sipario Aperto · dal 1979</p>
      {page === 'staff' ? (
        <>
          <h1>
            I volti della <em>compagnia</em>
          </h1>
          <div className="members">
            {staff.map((m) => (
              <article key={m.id}>
                {m.image ? (
                  <DeskImage loading="lazy" source={m.image} alt={m.alt || m.title} />
                ) : (
                  <div className="initials">
                    {m.title
                      .split(' ')
                      .map((w) => w[0])
                      .join('')}
                  </div>
                )}
                <h3>{m.title}</h3>
                <p>{m.role}</p>
                {m.body && (
                  <details>
                    <summary>Biografia</summary>
                    <p>{m.body}</p>
                  </details>
                )}
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <h1>
            {page === 'storia' ? (
              <>
                La nostra <em>storia</em>
              </>
            ) : (
              <>
                La <em>compagnia</em>
              </>
            )}
          </h1>
          <div className="split">
            <img
              src={page === 'storia' ? '/chi.jpg' : '/compagnia.jpg'}
              alt="La compagnia Sipario Aperto in scena"
            />
            <div>
              {page === 'storia' ? (
                <>
                  <h2>
                    Pagani, <em>1979</em>
                  </h2>
                  <p>
                    È qui che nasce Sipario Aperto. La compagnia si forma intorno alla tradizione teatrale
                    napoletana, fra le commedie di Eduardo Scarpetta e le storie di Eduardo De Filippo.
                  </p>
                  <h3>La nostra casa</h3>
                  <p>
                    In via Tommaso Cauciello, al Teatro La Locandina, ci ritroviamo per le prove, i laboratori
                    e le recite. Oggi il nostro repertorio va da Raffaele Viviani a William Shakespeare.
                  </p>
                  <Link className="text-link" to="/archivio">
                    Sfoglia l’archivio <FiArrowRight />
                  </Link>
                </>
              ) : (
                <>
                  <h2>
                    Il gruppo <em>teatrale</em>
                  </h2>
                  <p>
                    Siamo attori, registi e collaboratori di generazioni diverse. Ci incontriamo a Pagani, al
                    Teatro La Locandina, sotto la direzione artistica di Carmine De Pascale.
                  </p>
                  <p>
                    Accanto agli spettacoli della compagnia, ospitiamo altri artisti e ogni anno organizziamo
                    il laboratorio sull’arte dell’attore.
                  </p>
                  <div className="actions">
                    <Link className="action" to="/staff">
                      Conosci il gruppo <FiArrowRight />
                    </Link>
                    <Link className="text-link" to="/storia">
                      La storia <FiArrowRight />
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
export function Labs() {
  return (
    <div className="wrap section">
      <p className="eyebrow">Laboratori · Teatro La Locandina</p>
      <h1>L’arte dell’attore</h1>
      <div className="split workshop">
        <img src="/programmazione.png" alt="Il palcoscenico illuminato" />
        <div>
          <p className="eyebrow">Laboratorio annuale</p>
          <h2>Con Carmine De Pascale</h2>
          <p>
            Come si dà voce a un personaggio? Si parte dal respiro, si lavora sul movimento e si impara ad
            ascoltare chi è in scena con noi.
          </p>
          <p>
            Il laboratorio si tiene ogni anno al Teatro La Locandina di Pagani. Puoi contattarci in qualsiasi
            momento per conoscere il calendario, gli orari e le modalità di iscrizione.
          </p>
          <Link
            className="action"
            to={'/contatti?laboratorio=' + encodeURIComponent(labs[0].title) + '#scrivi'}
          >
            Chiedi informazioni <FiArrowUpRight />
          </Link>
        </div>
      </div>
    </div>
  );
}
export function Theatre() {
  return (
    <>
      <div className="wrap section">
        <p className="eyebrow">Prima della visita</p>
        <h1>
          Teatro <em>La Locandina</em>
        </h1>
        <div className="split">
          <img src="/hero-img.png" alt="Platea e sipario" />
          <div>
            <h2>
              La tua <em>serata</em>
            </h2>
            <p>
              La nostra sede è a Pagani, in via Tommaso Cauciello 18. Alcune repliche si tengono
              all’Auditorium Sant’Alfonso. Controlla la sede accanto alla data che hai scelto.
            </p>
            <div className="questions">
              <Guides />
              {[
                [
                  'Come prenoto?',
                  <>
                    Apri gli <Link to="/calendario">spettacoli</Link>, scegli la data e premi Prenota. In
                    biglietteria puoi scegliere i posti e consultare le modalità di pagamento disponibili.
                  </>,
                ],
                [
                  'Cosa porto in sala?',
                  'Tieni a portata di mano la conferma ricevuta via email e segui le indicazioni riportate per la tua replica.',
                ],
                [
                  'Ho esigenze di accessibilità',
                  <>
                    Per informazioni su accessi e posti in sala,{' '}
                    <Link to="/contatti">contatta la compagnia</Link> indicando la data e il teatro.
                  </>,
                ],
              ].map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <FiPlus />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Venue />
    </>
  );
}
export function Search() {
  const { items, list } = useDesk();
  const { upcoming, archive, status } = useProgramme();
  const [params, change] = useSearchParams();
  const query = params.get('q') || '';
  const results = [
    ...pages,
    ...[...upcoming, ...archive].map((s) => [
      detail(s.id),
      s.title,
      [s.author, s.cast, s.director, s.genre, s.description].join(' '),
    ]),
    ...list('staff').map((m) => ['/staff', m.title, m.role]),
    ...items
      .filter((i) => articleUrl(i))
      .map((i) => [articleUrl(i), i.title, [i.author, i.summary, i.body].join(' ')]),
    ...labs.map((l) => ['/laboratori', l.title, l.author]),
  ].filter(([, label, more]) => normalize(label + ' ' + (more || '')).includes(normalize(query)));
  return (
    <div className="wrap section">
      <h1>
        Cerca nel <em>sito</em>
      </h1>
      <label className="search all">
        <FiSearch />
        <input
          autoFocus
          type="search"
          aria-label="Cerca nel sito"
          value={query}
          onChange={(e) => change({ q: e.target.value }, { replace: true })}
          placeholder="Spettacoli, persone e pagine"
        />
      </label>
      {status === 'error' && <p role="status">Il calendario non è disponibile per la ricerca.</p>}
      {!results.length && (
        <p role="status">
          {status === 'loading' ? 'Ricerca in corso…' : 'Nessun risultato. Prova con un altro titolo o nome.'}
        </p>
      )}
      {results.map(([url, label]) => (
        <Link className="result" key={url + label} to={url}>
          {label}
          <FiArrowUpRight />
        </Link>
      ))}
    </div>
  );
}
const footerGroups = [
  { title: 'Spettacoli e attività', links: [1, 6, 2, 8] },
  { title: 'Compagnia e teatro', links: [3, 4, 5, 9] },
  { title: 'Notizie e contatti', links: [11, 12, 7, 10] },
];

export function Footer({ preferences, children }) {
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState(null);
  useEffect(() => setExpanded(null), [pathname]);
  function backToTop() {
    document.getElementById('contenuto')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <Brand />
            <div className="social">
              <a href="https://www.instagram.com/siparioaperto_79/" aria-label="Instagram">
                <FaInstagram />
              </a>
              <a href={CHANNEL_URL} aria-label="YouTube">
                <FaYoutube />
              </a>
              <a href="https://www.facebook.com/profile.php?id=61580420651607" aria-label="Facebook">
                <FaFacebookF />
              </a>
            </div>
          </div>
          {footerGroups.map(({ title, links }, index) => (
            <nav key={title} aria-label={title} className="foot-group">
              <button
                type="button"
                className="foot-toggle"
                aria-expanded={expanded === index}
                aria-controls={'foot-links-' + index}
                onClick={() => setExpanded(expanded === index ? null : index)}
              >
                {title}
                <FiPlus aria-hidden="true" />
              </button>
              <div className="foot-links" id={'foot-links-' + index}>
                {links.map((i) => (
                  <Link
                    key={i}
                    to={pages[i][0]}
                    onClick={() => {
                      if (pathname === pages[i][0]) backToTop();
                      setExpanded(null);
                    }}
                  >
                    {pages[i][1]}
                  </Link>
                ))}
                {index === 0 && pathname !== '/contatti' && (
                  <a href={booking}>
                    Biglietteria <FiArrowUpRight />
                  </a>
                )}
              </div>
            </nav>
          ))}
        </div>
        <div className="foot-bottom">
          <div className="foot-utilities">
            {children}
            <a href="/redazione.html">
              <FiEdit3 aria-hidden="true" />
              Redazione
            </a>
            <button type="button" onClick={backToTop} aria-label="Torna in alto" className="foot-up">
              <FiArrowUp />
            </button>
          </div>
          <div className="foot-policy">
            <Link to="/privacy">Privacy e cookie</Link>
            <button type="button" onClick={preferences}>
              Preferenze cookie
            </button>
          </div>
          <div className="foot-credits">
            <span>© {new Date().getFullYear()} Sipario Aperto</span>
            <a href="https://marcoamantea.it/">
              Web design · Marco Amantea <FiArrowUpRight />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
