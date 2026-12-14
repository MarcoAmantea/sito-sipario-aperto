import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'framer-motion';
import { FiArrowUpRight, FiArrowDown, FiArrowLeft, FiArrowRight, FiPlay, FiPause, FiPlus } from 'react-icons/fi';
import { events, isPast } from '../data/events';
import { SeasonProgram } from './Season';

const booking = 'https://booking.teatrolalocandina.it/';
const enter = { opacity: 1, y: 0 };
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return <motion.div className="reading-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />;
}
function Entrance({ children, className = '' }) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={reduced ? false : { opacity: 0, y: 30 }} whileInView={enter} viewport={{ once: true, amount: .12 }} transition={{ duration: .7 }}>{children}</motion.div>;
}
function Go({ to, children, outline = false }) {
  return <Link to={to} className={`action ${outline ? 'outline' : ''}`}>{children}<FiArrowUpRight /></Link>;
}
function Book({ children = 'Prenota il tuo posto' }) {
  return <a className="action" href={booking} target="_blank" rel="noopener noreferrer">{children}<FiArrowUpRight /></a>;
}
function Eyebrow({ children }) { return <p className="eyebrow"><span />{children}</p>; }

function Productions() {
  const shows = events.filter(e => e.type === 'Spettacoli');
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const current = shows[index];
  const move = delta => setIndex(i => (i + delta + shows.length) % shows.length);
  return <section className="wrap section production-section" id="scopri">
    <Entrance className="section-heading"><div><Eyebrow>Dentro le nostre storie</Eyebrow><h2>Il palco cambia.<br /><em>L’emozione resta.</em></h2></div><Link className="text-link" to="/calendario">Esplora il cartellone <FiArrowUpRight /></Link></Entrance>
    <div className="production-selector" role="group" aria-label="Scegli una produzione">{shows.map((show, i) => <button key={show.id} type="button" aria-pressed={index === i} aria-controls="production-panel" onClick={() => setIndex(i)}><span>0{i + 1}</span>{show.title}<FiArrowUpRight /></button>)}</div>
    <div className="production-stage" id="production-panel" aria-live="polite" aria-atomic="true">
      <AnimatePresence mode="wait" initial={false}><motion.div className="production-panel" key={current.id} initial={reduced ? false : { opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .24 }}>
        <div className="production-copy"><span className="status-chip">{isPast(current) ? 'Dal nostro archivio · 2025/2026' : 'In programmazione'}</span><h3>{current.title}</h3><p className="production-author">{current.author}</p><p>{current.description}</p><Go to={`/calendario?spettacolo=${current.id}`}>Entra nello spettacolo</Go></div>
        <Link to={`/calendario?spettacolo=${current.id}`} className="production-art"><img src={current.image} alt={`Scopri ${current.title}`} loading="lazy" /><span className="art-caption">SIPARIO APERTO · PRODUZIONI TEATRALI</span></Link>
      </motion.div></AnimatePresence>
      <div className="production-controls"><span>0{index + 1} <i>/ 0{shows.length}</i></span><button aria-label="Produzione precedente" onClick={() => move(-1)}><FiArrowLeft /></button><button aria-label="Produzione successiva" onClick={() => move(1)}><FiArrowRight /></button></div>
    </div>
    <p className="season-note">Le date e i posti disponibili per i prossimi spettacoli sono sul nostro <a href={booking} target="_blank" rel="noopener noreferrer">sito di prenotazione <FiArrowUpRight /></a>.</p>
  </section>;
}

export function HomeExperience({ ribbon }) {
  const film = useRef(null);
  const stage = useRef(null);
  const manualPause = useRef(false);
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const element = film.current;
    if (reduced) { element.pause(); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !manualPause.current && !document.hidden) element.play().catch(() => {});
      else element.pause();
    }, { threshold: .12 });
    const visibility = () => { if (document.hidden) element.pause(); else if (!manualPause.current && stage.current.getBoundingClientRect().bottom > 0) element.play().catch(() => {}); };
    observer.observe(element);
    document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', visibility); element.pause(); };
  }, [reduced]);
  function toggle() {
    manualPause.current = playing;
    if (playing) film.current.pause();
    else film.current.play().catch(() => setPlaying(false));
  }
  function spotlight(event) {
    if (reduced || event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  }
  return <>
    <section className="cinema-hero" ref={stage} onPointerMove={spotlight}>
      <img className="cinema-poster" src="/hero-img.png" alt="Il sipario rosso di un teatro" fetchpriority="high" />
      <video ref={film} className={`cinema-film ${playing ? 'is-playing' : ''}`} src="/hero.mp4" poster="/hero-img.png" muted loop playsInline preload={reduced ? 'none' : 'metadata'} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setPlaying(false)} aria-hidden="true" />
      <div className="cinema-vignette" /><div className="cinema-light" aria-hidden="true" />
      <div className="cinema-top"><span><i /> TEATRO LA LOCANDINA · PAGANI</span><span>INDIPENDENTI. APPASSIONATI. DAL 1979.</span></div>
      <div className="cinema-layout"><div><motion.h1 initial={reduced ? false : { opacity: 0, y: 35 }} animate={enter} transition={{ duration: .85 }}><span className="outline-word">Senti.</span><span>Vivi.</span><em>Il teatro.</em></motion.h1></div><Entrance className="cinema-aside"><span className="hero-year">1979<span>IL NOSTRO PRIMO ATTO</span></span><p>Le luci si abbassano. <br />Le storie prendono vita. <br /><strong>E tu ne fai parte.</strong></p><Book /><Go to="/video" outline>Guarda la compagnia</Go></Entrance></div>
      <div className="cinema-bottom"><a href="#scopri"><span className="scroll-orbit"><FiArrowDown /></span>IL BELLO COMINCIA QUI</a><button type="button" onClick={toggle} aria-pressed={playing}>{playing ? <FiPause /> : <FiPlay />}{playing ? 'Pausa atmosfera' : 'Avvia atmosfera'}</button><span>SIPARIO APERTO · DAL 1979</span></div>
    </section>
    {ribbon}
    <SeasonProgram />
    <Productions />
    <section className="company-editorial"><div className="wrap"><div className="editorial-top"><Eyebrow>Non solo una compagnia</Eyebrow><span>01 / LE PERSONE</span></div><Entrance><h2>Ci incontriamo.<br />Ci mettiamo in gioco.<br /><em>Diventiamo teatro.</em></h2></Entrance><div className="editorial-grid"><Entrance className="editorial-photo"><img src="/compagnia.jpg" alt="La compagnia Sipario Aperto insieme sul palco" loading="lazy" /><span>VOLTI DIVERSI. LA STESSA PASSIONE.</span></Entrance><Entrance className="editorial-copy"><p>Dal 1979, a Pagani, portiamo in scena la tradizione napoletana e le storie che continuano a parlarci. Generazioni diverse, una casa comune: il Teatro La Locandina.</p><Go to="/chi-siamo" outline>Conosci la compagnia</Go><div className="editorial-facts"><div><strong>17</strong><span>Volti, una compagnia</span></div><div><strong>1979</strong><span>L’inizio della storia</span></div></div></Entrance></div></div></section>
    <section className="wrap section experience-paths"><Entrance className="section-heading"><div><Eyebrow>Scegli come viverlo</Eyebrow><h2>Il teatro, <em>a modo tuo.</em></h2></div></Entrance><div className="path-grid"><Link to="/calendario?tipo=Laboratori" className="path-card"><img src="/lab.png" alt="" loading="lazy" /><div><span>02 / METTITI IN GIOCO</span><h3>La prossima voce<br />potrebbe essere <em>la tua.</em></h3><p>Voce, corpo, immaginazione.<br />Scopri i nostri laboratori.</p><span className="path-arrow"><FiArrowUpRight /></span></div></Link><Link to="/video" className="path-card replay-path"><img src="/covers/voci.jpg" alt="" loading="lazy" /><div><span>03 / RIACCENDI LA SCENA</span><h3>Un’altra volta.<br /><em>Un’altra emozione.</em></h3><p>Trailer e spettacoli da rivedere.<br />Il sipario resta aperto.</p><span className="path-arrow"><FiPlay /></span></div></Link></div></section>
    <section className="ticket-section"><div className="wrap ticket-inner"><div><Eyebrow>Il tuo prossimo applauso</Eyebrow><h2>Ci manca solo<br /><em>il tuo posto.</em></h2><p>Scopri gli spettacoli in programmazione e scegli dove sederti.<br />Ci vediamo al Teatro La Locandina.</p><Book /></div><a href={booking} target="_blank" rel="noopener noreferrer" className="theatre-ticket" aria-label="Scegli il tuo posto sul sito di prenotazione"><span>SIPARIO APERTO ↗</span><strong>UNA SERA.<br />MILLE<br /><em>EMOZIONI.</em></strong><span className="ticket-perforation" /><span>TEATRO LA LOCANDINA<br />PAGANI · PRENOTA ONLINE</span><div className="ticket-bars" aria-hidden="true" /></a></div></section>
  </>;
}

const chapters = [
  ['1979', 'Il primo atto.', 'Sipario Aperto nasce a Pagani. La passione per il teatro diventa un progetto condiviso, radicato nella tradizione napoletana.'],
  ['La casa', 'Teatro La Locandina.', 'Un luogo in cui ritrovarsi, provare e andare in scena. La nostra casa è in Via Tommaso Cauciello 18, a Pagani.'],
  ['Oggi', 'La storia continua.', 'Spettacoli, laboratori e collaborazioni: sotto la direzione artistica di Carmine De Pascale, generazioni diverse condividono il palcoscenico.'],
];
export function StoryChapters() {
  const [active, setActive] = useState(0);
  return <section className="story-chapters" aria-label="La nostra storia"><div className="chapter-buttons" role="group" aria-label="Scegli un capitolo">{chapters.map(([year], i) => <button key={year} aria-pressed={i === active} aria-controls="story-chapter" onClick={() => setActive(i)}><span>0{i + 1}</span>{year}<FiArrowUpRight /></button>)}</div><div id="story-chapter" className="chapter-copy" aria-live="polite"><span className="chapter-number" aria-hidden="true">0{active + 1}</span><div><h3>{chapters[active][1]}</h3><p>{chapters[active][2]}</p></div></div></section>;
}
export function VisitQuestions() {
  return <section className="wrap section visit-questions"><div><Eyebrow>Prima di alzare il sipario</Eyebrow><h2>Ci pensiamo<br /><em>insieme.</em></h2></div><div className="question-list">{[
    ['Come prenoto i posti?', <>Sul nostro <a href={booking} target="_blank" rel="noopener noreferrer">sito di prenotazione online</a> puoi consultare gli spettacoli in programmazione e scegliere i posti disponibili.</>],
    ['Come partecipo a un laboratorio?', <>Scopri i <Link to="/calendario?tipo=Laboratori">laboratori</Link> e scrivici usando il modulo qui sopra, selezionando “Laboratori”. Ti daremo informazioni sulle prossime attività.</>],
    ['Dove si trova il teatro?', <>Il Teatro La Locandina è in Via Tommaso Cauciello 18, 84016 Pagani (SA). <a href="https://maps.google.com/?q=Via+Tommaso+Cauciello+18,+Pagani+SA" target="_blank" rel="noopener noreferrer">Apri le indicazioni stradali.</a></>],
  ].map(([q, a]) => <details key={q}><summary>{q}<FiPlus /></summary><p>{a}</p></details>)}</div></section>;
}
