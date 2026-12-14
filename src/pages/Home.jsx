import { useMemo, useState, useEffect, useRef } from "react";
import { Container, Row, Col, Button, Card, Badge } from "react-bootstrap";
import { motion, AnimatePresence } from "framer-motion";
import { FiCalendar, FiMapPin, FiPlay } from "react-icons/fi";
import { FaFacebookF, FaInstagram, FaYoutube, FaQuoteLeft } from "react-icons/fa";
import { Link } from "react-router-dom";

/* ---------- Utility ---------- */
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const toDate = (iso) => {
  if (!iso) return null;
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
};

const endOfDay = (dateLike) => {
  const d = new Date(dateLike);
  d.setHours(23, 59, 59, 999);
  return d;
};

const startOfDay = (dateLike) => {
  const d = new Date(dateLike);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getStatus = (startISO, endISO) => {
  const now = new Date();
  const start = toDate(startISO);
  const end = toDate(endISO) || start;

  if (!start) return { label: "", cls: "", variant: "secondary" };

  const endEOD = endOfDay(end);

  if (now < start) return { label: "In programmazione", cls: "programmazione", variant: "warning" };
  if (now > endEOD) return { label: "Concluso", cls: "passato", variant: "danger" };
  return { label: "In corso", cls: "in-corso", variant: "success" };
};

const monthName = (isoOrDate) =>
  new Intl.DateTimeFormat("it-IT", { month: "long" }).format(
    isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate)
  );

const formatSeasonLabel = (start, end) => `${start.getFullYear()}/${end.getFullYear()}`;

function getCurrentTheatricalSeason(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-based

  if (month >= 8) {
    const start = new Date(year, 8, 1, 0, 0, 0, 0); // 1 settembre
    const end = new Date(year + 1, 7, 31, 23, 59, 59, 999); // 31 agosto
    return { start, end, label: formatSeasonLabel(start, end) };
  }

  const start = new Date(year - 1, 8, 1, 0, 0, 0, 0);
  const end = new Date(year, 7, 31, 23, 59, 59, 999);
  return { start, end, label: formatSeasonLabel(start, end) };
}

function isEventInSeason(event, seasonStart, seasonEnd) {
  const start = toDate(event.start);
  const end = toDate(event.end) || start;
  if (!start) return false;

  const eventStart = startOfDay(start);
  const eventEnd = endOfDay(end);

  return eventEnd >= seasonStart && eventStart <= seasonEnd;
}

function sortEventsByStartAsc(a, b) {
  return (toDate(a.start)?.getTime() || 0) - (toDate(b.start)?.getTime() || 0);
}

function sortEventsByEndDesc(a, b) {
  const aEnd = endOfDay(toDate(a.end) || toDate(a.start) || 0).getTime();
  const bEnd = endOfDay(toDate(b.end) || toDate(b.start) || 0).getTime();
  return bEnd - aEnd;
}

/* ---------- Mini components ---------- */
function SocialBtn({ href, label, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="d-inline-flex align-items-center justify-content-center"
      style={{
        width: 46,
        height: 46,
        borderRadius: 999,
        background:
          "linear-gradient(180deg, rgba(255,255,255,.16), rgba(255,255,255,.08))",
        color: "#fff",
        border: "1px solid rgba(255,255,255,.18)",
        boxShadow:
          "0 10px 30px rgba(0,0,0,.35), inset 0 0 18px rgba(255,255,255,.06)",
        transition: "transform .14s ease, background .2s ease",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
      onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
    >
      <span
        style={{
          fontSize: 18,
          lineHeight: 0,
          display: "inline-flex",
          transform: "translateY(0.5px)",
        }}
      >
        {children}
      </span>
    </a>
  );
}

function KineticTitle({ text }) {
  const letters = text.split("");
  return (
    <div
      aria-label={text}
      role="heading"
      className="d-inline-flex flex-wrap justify-content-center gap-1"
      style={{ fontFamily: "'Playfair Display',serif", fontWeight: 900 }}
    >
      {letters.map((ch, i) => (
        <motion.span
          key={i}
          initial={{ y: 50, opacity: 0, rotateX: 90 }}
          animate={{ y: 0, opacity: 1, rotateX: 0 }}
          transition={{ duration: 0.6, delay: i * 0.03, ease: "easeOut" }}
          style={{
            display: "inline-block",
            fontSize: "clamp(2rem,5vw,4rem)",
            lineHeight: 1.05,
            textShadow: "0 10px 35px rgba(0,0,0,.6)",
          }}
        >
          {ch === " " ? "\u00A0" : ch}
        </motion.span>
      ))}
    </div>
  );
}

function TiltCard({ children }) {
  const ref = useRef(null);
  const [r, setR] = useState({ rx: 0, ry: 0 });
  return (
    <motion.div
      ref={ref}
      onMouseMove={(e) => {
        const rect = ref.current.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        setR({ rx: clamp(-y * 8, -8, 8), ry: clamp(x * 8, -8, 8) });
      }}
      onMouseLeave={() => setR({ rx: 0, ry: 0 })}
      style={{ transformStyle: "preserve-3d" }}
      animate={{ rotateX: r.rx, rotateY: r.ry }}
      transition={{ type: "spring", stiffness: 160, damping: 12 }}
    >
      {children}
    </motion.div>
  );
}

function EventCard({ ev, i, past = false }) {
  const isLab = ev.kind === "laboratorio";
  const st = getStatus(ev.start, ev.end);
  const monthOnly = ev.start ? monthName(ev.start) : "";

  return (
    <Col xs={12} sm={6} lg={4} className="mb-3" key={`${ev.title}-${i}`}>
      <TiltCard>
        <Card
          className={`h-100 shadow-sm ${isLab ? "card-lab" : ""}`}
          style={{
            background: "rgba(255,255,255,.04)",
            color: "#fff",
            border: isLab
              ? "1px solid rgba(255,223,88,.55)"
              : "1px solid rgba(255,255,255,.12)",
          }}
        >
          <div className={`ratio ratio-4x3 ${isLab ? "img-lab" : ""}`}>
            <img
              src={ev.poster}
              alt={`Locandina ${ev.title}`}
              className="w-100 h-100"
              style={{ objectFit: "cover" }}
              onError={(e) =>
                (e.currentTarget.src = `https://picsum.photos/seed/${i + 100}/600/450`)
              }
            />
          </div>

          <Card.Body className="d-flex flex-column">
            <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
              <Card.Title className="mb-0" style={{ fontSize: "1rem", lineHeight: 1.1 }}>
                {ev.title}
              </Card.Title>

              <Badge bg={st.variant} className={isLab ? "badge-lab" : ""}>
                {st.label}
              </Badge>
            </div>

            <Card.Text className="mb-2" style={{ opacity: 0.95 }}>
              {ev.excerpt}
            </Card.Text>

            <div className="d-flex align-items-center gap-2 small mb-1">
              <FiCalendar />
              <small>
                {isLab ? ev.timeLabel : `Nel mese di ${monthOnly}`}
              </small>
            </div>

            <div className="d-flex align-items-center gap-2 small mb-3">
              <FiMapPin />
              <small>
                {ev.venue} — {ev.city}
              </small>
            </div>

            <div className="d-flex justify-content-between align-items-center mt-auto">
              {past ? (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled
                  style={{ cursor: "not-allowed", opacity: 0.7 }}
                >
                  Terminato
                </Button>
              ) : (
                <Button
                  as={Link}
                  to={ev.link || "/contatti"}
                  variant="light"
                  size="sm"
                  className={isLab ? "btn-lab" : ""}
                >
                  {isLab ? "Iscriviti" : "Prenota"}
                </Button>
              )}
            </div>
          </Card.Body>
        </Card>
      </TiltCard>
    </Col>
  );
}

/* ---------- Pagina ---------- */
export default function Home() {
  const events = useMemo(
    () => [
      {
        kind: "spettacolo",
        title: "Le voci di dentro",
        excerpt:
          "Commedia di Eduardo De Filippo che intreccia sogno e realtà: un presunto omicidio scatena sospetti e rivelazioni nella Napoli del dopoguerra, tra ironia e tensione morale.",
        poster: "/covers/voci.jpg",
        link: "/contatti",
        venue: "Teatro La Locandina",
        city: "Pagani (SA)",
        start: "2025-10-03",
        end: "2025-10-19",
        timeLabel: "Venerdì e Sabato ore 21.00 • Domenica ore 18.30",
      },
      {
        kind: "spettacolo",
        title: "Il medico dei pazzi",
        excerpt:
          "Capolavoro comico di Eduardo Scarpetta: Felice Sciosciammocca, ignaro, scambia una casa di cura per una pensione e dà vita a una valanga di equivoci irresistibili.",
        poster: "/covers/medico-pazzi.jpg",
        link: "/contatti",
        venue: "Teatro La Locandina",
        city: "Pagani (SA)",
        start: "2025-12-05",
        end: "2025-12-28",
        timeLabel: "Venerdì e Sabato ore 21.00 • Domenica ore 18.30",
      },
      {
        kind: "spettacolo",
        title: "Romeo e Giulietta",
        excerpt:
          "Il dramma senza tempo di Shakespeare: l’amore travolgente di due giovani sfida l’odio tra Montecchi e Capuleti in una Verona divisa e tragica.",
        poster: "/romeo.jpg",
        link: "/contatti",
        venue: "Teatro La Locandina",
        city: "Pagani (SA)",
        start: "2026-02-01",
        end: "2026-02-28",
        timeLabel: "Venerdì e Sabato ore 21.00 • Domenica ore 18.30",
      },
      {
        kind: "laboratorio",
        title: "Laboratorio teatrale",
        excerpt:
          "Condotto da Carmine De Pascale: un percorso pratico per esplorare voce, corpo e presenza scenica con esercizi, improvvisazione e lavoro di ensemble.",
        poster: "/lab.png",
        link: "/contatti",
        venue: "Teatro La Locandina",
        city: "Pagani (SA)",
        start: "2025-10-30",
        end: "2026-06-30",
        timeLabel: "Ogni giovedì • 18:00–19:30",
      },
    ],
    []
  );

  const quotes = useMemo(
    () => [
      { text: "Il teatro dove la magia incontra l'anima.", author: "Sipario Aperto" },
      { text: "La scena si illumina quando il pubblico trattiene il respiro.", author: "Critica di Spettacolo" },
      { text: "Passione, mestiere, territorio: la compagnia che emoziona.", author: "Spettatore" },
      { text: "Una serata di risate genuine e cuore napoletano: indimenticabile.", author: "Spettatore entusiasta" },
      { text: "Sul palcoscenico di Sipario Aperto, ogni parola diventa vita.", author: "Recensione teatrale" },
      { text: "Si entra come spettatori, si esce come parte della storia.", author: "Pubblico in sala" },
      { text: "Un gruppo che fa del teatro un atto d’amore autentico.", author: "Rubrica Culturale" },
      { text: "Ridere, pensare, emozionarsi: questo è il loro linguaggio universale.", author: "Giornale Locale" },
      { text: "La passione è palpabile, la professionalità impeccabile.", author: "Critico di scena" },
      { text: "Ogni spettacolo è un piccolo capolavoro di verità e ironia.", author: "Spettatore abituale" },
      { text: "Un teatro che parla al cuore prima ancora che alla mente.", author: "Rivista Culturale" },
      { text: "Sul palco non recitano: vivono. E il pubblico vive con loro.", author: "Cronache di Teatro" },
      { text: "Un’esperienza che unisce generazioni, risate e poesia.", author: "Pubblico" },
      { text: "Sipario Aperto restituisce al teatro il suo respiro umano.", author: "Recensore teatrale" },
      { text: "Ogni gesto e ogni battuta sanno di verità.", author: "Spettatore commosso" },
      { text: "Una compagnia che porta la cultura teatrale tra la gente, con la gente.", author: "Rassegna Teatrale" },
      { text: "Si ride, si sogna, si riflette. È il teatro come dovrebbe essere sempre.", author: "Recensione locale" },
      { text: "Un equilibrio perfetto tra leggerezza e profondità.", author: "Pubblico in prima fila" },
      { text: "Emozioni vere, energia contagiosa, talento puro.", author: "Pagina Cultura" },
      { text: "Ogni spettacolo è una carezza all’anima e una scossa al cuore.", author: "Critica Teatrale Regionale" },
      { text: "Un gruppo di artisti che onora il palcoscenico con sincerità.", author: "Rubrica Spettacoli" },
      { text: "Il sorriso di chi recita e l’applauso di chi guarda: un cerchio perfetto.", author: "Spettatore" },
      { text: "Il teatro, qui, torna ad essere incontro, comunità, emozione.", author: "Rivista di Spettacolo" },
      { text: "La verità della scena e la forza del gruppo: Sipario Aperto conquista tutti.", author: "Recensione online" },
      { text: "Un applauso non basta per racchiudere ciò che si prova.", author: "Pubblico" },
      { text: "Ogni spettacolo è una festa di luce, voce e umanità.", author: "Osservatore Teatrale" },
      { text: "Un teatro che parla la lingua della passione e del territorio.", author: "Settimanale Culturale" },
      { text: "Ridere con intelligenza, commuoversi con leggerezza: la loro firma.", author: "Spettatrice" },
      { text: "Un’esperienza che resta impressa ben oltre il sipario.", author: "Recensione pubblica" },
    ],
    []
  );

  const [qIndex, setQIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setQIndex((i) => (i + 1) % quotes.length), 4200);
    return () => clearInterval(id);
  }, [quotes.length]);

  useEffect(() => {
    const layer = document.getElementById("spotlightLayer");
    const hero = document.getElementById("hero");
    if (!layer || !hero) return;

    const onMove = (e) => {
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      layer.style.setProperty("--x", `${x}px`);
      layer.style.setProperty("--y", `${y}px`);
    };

    const center = () => {
      const rect = hero.getBoundingClientRect();
      layer.style.setProperty("--x", `${rect.width / 2}px`);
      layer.style.setProperty("--y", `${rect.height * 0.45}px`);
    };

    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", center);
    center();

    return () => {
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", center);
    };
  }, []);

  const scrollToId = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const season = useMemo(() => getCurrentTheatricalSeason(new Date()), []);
  const now = useMemo(() => new Date(), []);
  const oneMonthAgo = useMemo(() => {
    const d = new Date(now);
    d.setMonth(d.getMonth() - 1);
    return d;
  }, [now]);

  const { activeEvents, pastSeasonEvents } = useMemo(() => {
    const seasonEvents = events.filter((ev) => isEventInSeason(ev, season.start, season.end));

    const active = seasonEvents
      .filter((ev) => {
        const start = toDate(ev.start);
        const end = toDate(ev.end) || start;
        if (!start) return false;

        const eventEnd = endOfDay(end);

        return eventEnd >= now || start >= oneMonthAgo;
      })
      .filter((ev) => getStatus(ev.start, ev.end).label !== "Concluso")
      .sort(sortEventsByStartAsc);

    const past = seasonEvents
      .filter((ev) => getStatus(ev.start, ev.end).label === "Concluso")
      .sort(sortEventsByEndDesc);

    return {
      activeEvents: active,
      pastSeasonEvents: past,
    };
  }, [events, season.start, season.end, now, oneMonthAgo]);

  return (
    <>
      {/* ====== HERO ====== */}
      <section
        id="hero"
        className="position-relative"
        style={{
          minHeight: "100vh",
          background: "#000",
          color: "#fff",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
          <video
            className="w-100 h-100"
            style={{ objectFit: "cover", opacity: 0.6, pointerEvents: "none" }}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/hero-img.png"
          >
            <source src="/hero-1080p.mp4" type="video/mp4" />
            <source src="/hero.mp4" type="video/mp4" />
          </video>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(0,0,0,.68), rgba(0,0,0,.45) 40%, rgba(0,0,0,.8))",
            }}
          />
          <div id="spotlightLayer" className="spotlight" />
        </div>

        <Container
          style={{ position: "relative", zIndex: 2, minHeight: "100vh" }}
          className="d-flex align-items-center text-center"
        >
          <div className="w-100">
            <KineticTitle text={"Il teatro allunga la vita"} />

            <motion.p
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="mx-auto mt-3"
              style={{
                maxWidth: 880,
                opacity: 0.95,
                fontSize: "clamp(1rem,2.2vw,1.2rem)",
              }}
            >
              Compagnia Teatrale <strong>Sipario Aperto</strong>
            </motion.p>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.8 }}
              className="mt-3 mx-auto d-flex flex-column align-items-center"
              style={{ width: "fit-content" }}
            >
              <Button as={Link} to="/calendario" size="lg" variant="light" className="w-auto position-relative mb-3">
                <span className="position-relative" style={{ zIndex: 2 }}>
                  Vai alla programmazione
                </span>
                <span
                  className="position-absolute top-0 start-0 w-100 h-100"
                  style={{
                    borderRadius: 999,
                    boxShadow: "0 0 0 1px #fff inset, 0 0 20px rgba(255,255,255,.35)",
                  }}
                />
              </Button>

              <div className="d-flex justify-content-center gap-3">
                <SocialBtn href="https://www.facebook.com/profile.php?id=61580420651607" label="Facebook">
                  <FaFacebookF />
                </SocialBtn>
                <SocialBtn href="https://www.instagram.com/siparioaperto_79/" label="Instagram">
                  <FaInstagram />
                </SocialBtn>
                <SocialBtn href="https://www.youtube.com/@sipario_aperto" label="YouTube">
                  <FaYoutube />
                </SocialBtn>
              </div>
            </motion.div>

            <div className="mt-3" style={{ minHeight: 28 }}>
              <small style={{ opacity: 0.92, fontSize: "clamp(.95rem, 2vw, 1rem)" }}>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={qIndex}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.35 }}
                    style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                  >
                    <FaQuoteLeft style={{ opacity: 0.8 }} /> {quotes[qIndex].text} —{" "}
                    <span style={{ opacity: 0.85 }}>{quotes[qIndex].author}</span>
                  </motion.span>
                </AnimatePresence>
              </small>
            </div>

            <div className="mt-4">
              <div className="scroll-cue" />
            </div>
          </div>
        </Container>
      </section>

      {/* ====== CHI SIAMO ====== */}
      <section id="chi-siamo" className="py-5" style={{ background: "linear-gradient(180deg,#000,#0b0b12)" }}>
        <Container>
          <Row className="align-items-center g-4">
            <Col md={6}>
              <h2
                className="mb-3 text-light"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "clamp(1.6rem,2.6vw,2.2rem)",
                }}
              >
                Chi siamo
              </h2>
              <p className="text-light" style={{ opacity: 0.9 }}>
                Siamo una compagnia indipendente nata a Pagani. Mettiamo in scena grandi classici e nuovi testi,
                con un linguaggio accessibile e una cura artigianale di scenografie, costumi e luci.
              </p>
              <ul className="text-light mb-0" style={{ opacity: 0.95 }}>
                <li>Regie d'autore e formazione costante</li>
                <li>Collaborazioni con scuole e realtà del territorio</li>
                <li>Accessibilità, prezzi popolari, tournée regionali</li>
              </ul>
              <div className="mt-3 d-flex gap-2">
                <Button as={Link} to="/chi-siamo" variant="light">
                  Scopri Chi Siamo
                </Button>
                <Button variant="outline-light" onClick={() => scrollToId("eventi")}>
                  Vedi gli spettacoli
                </Button>
              </div>
            </Col>
            <Col md={6}>
              <TiltCard>
                <div className="ratio ratio-16x9 rounded overflow-hidden shadow-lg" style={{ border: "1px solid rgba(255,255,255,.15)" }}>
                  <img
                    src="/compagnia.jpg"
                    alt="La compagnia in scena"
                    className="w-100 h-100"
                    style={{ objectFit: "cover" }}
                    onError={(e) => (e.currentTarget.src = "https://picsum.photos/1280/720?blur=2")}
                  />
                </div>
              </TiltCard>
            </Col>
          </Row>
        </Container>
      </section>

      {/* ====== EVENTI ATTIVI ====== */}
      <section id="eventi" className="py-5" style={{ background: "linear-gradient(180deg,#0b0b12,#0f0f22)" }}>
        <Container>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-3 gap-2">
            <div>
              <h2
                className="text-light mb-0"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "clamp(1.6rem,2.6vw,2.2rem)",
                }}
              >
                Prossimi eventi
              </h2>
              <div className="text-light mt-1" style={{ opacity: 0.75, fontSize: 14 }}>
                In corso e in programmazione • Stagione teatrale {season.label}
              </div>
            </div>
          </div>

          {activeEvents.length > 0 ? (
            <Row>
              {activeEvents.map((ev, i) => (
                <EventCard ev={ev} i={i} key={`active-${ev.title}-${i}`} />
              ))}
            </Row>
          ) : (
            <div
              className="rounded-4 p-4 text-light"
              style={{
                background: "rgba(255,255,255,.04)",
                border: "1px solid rgba(255,255,255,.12)",
              }}
            >
              Al momento non ci sono eventi in corso o in programmazione nella stagione teatrale {season.label}.
            </div>
          )}
        </Container>
      </section>

      {/* ====== EVENTI TRASCORSI ====== */}
      <section
        id="eventi-trascorsi"
        className="py-5"
        style={{ background: "linear-gradient(180deg,#0f0f22,#0b0b12)" }}
      >
        <Container>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-3 gap-2">
            <div>
              <h2
                className="text-light mb-0"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "clamp(1.6rem,2.6vw,2.2rem)",
                }}
              >
                Eventi trascorsi
              </h2>
              <div className="text-light mt-1" style={{ opacity: 0.75, fontSize: 14 }}>
                Dalla stagione teatrale {season.label}
              </div>
            </div>
          </div>

          {pastSeasonEvents.length > 0 ? (
            <Row>
              {pastSeasonEvents.map((ev, i) => (
                <EventCard ev={ev} i={i} past key={`past-${ev.title}-${i}`} />
              ))}
            </Row>
          ) : (
            <div
              className="rounded-4 p-4 text-light"
              style={{
                background: "rgba(255,255,255,.04)",
                border: "1px solid rgba(255,255,255,.12)",
              }}
            >
              Non ci sono ancora eventi conclusi nella stagione teatrale {season.label}.
            </div>
          )}
        </Container>
      </section>

      {/* ====== RECENSIONI ====== */}
      <section id="recensioni" className="py-5" style={{ background: "linear-gradient(180deg,#0f0f22,#0a0a12)" }}>
        <Container>
          <h2
            className="text-center text-light mb-4"
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "clamp(1.6rem,2.6vw,2.2rem)",
            }}
          >
            Dicono di noi
          </h2>
          <div className="marquee-mask">
            <motion.div
              initial={{ x: 0 }}
              animate={{ x: "-30%" }}
              transition={{ repeat: Infinity, duration: 90, ease: "linear" }}
              className="marquee-track"
            >
              {[...quotes, ...quotes].map((q, idx) => (
                <figure
                  key={idx}
                  className="p-3 p-md-4 rounded"
                  style={{
                    background: "rgba(255,255,255,.06)",
                    border: "1px solid rgba(255,255,255,.12)",
                    color: "#fff",
                    minWidth: 360,
                    maxWidth: 460,
                  }}
                >
                  <blockquote className="mb-2" style={{ fontStyle: "italic" }}>
                    “{q.text}”
                  </blockquote>
                  <figcaption style={{ opacity: 0.85, fontSize: 14 }}>— {q.author}</figcaption>
                </figure>
              ))}
            </motion.div>
          </div>
        </Container>
      </section>

      {/* ====== VIDEO ====== */}
      <section id="video" className="position-relative py-5 py-md-6">
        <div style={{ position: "absolute", inset: 0, zIndex: 0, overflow: "hidden" }}>
          <video
            className="w-100 h-100"
            style={{
              objectFit: "cover",
              filter: "contrast(1.05) brightness(.8)",
              transform: "scale(1.02)",
            }}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/hero-img.png"
          >
            <source src="/cinema.mp4" type="video/mp4" />
          </video>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(1200px 600px at 50% 10%, rgba(255,255,255,.08), transparent 55%), linear-gradient(180deg, rgba(0,0,0,.35) 0%, rgba(0,0,0,.80) 85%, #000)",
            }}
          />
        </div>

        <Container style={{ position: "relative", zIndex: 1 }}>
          <Row className="align-items-center">
            <Col lg={{ span: 10, offset: 1 }} className="text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.8 }}
                className="d-inline-flex flex-column align-items-center gap-3"
              >
                <Link to="/video">
                  <motion.button
                    className="d-inline-flex align-items-center justify-content-center"
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 999,
                      border: "1px solid rgba(255,255,255,.35)",
                      background: "rgba(255,255,255,.08)",
                      boxShadow: "0 12px 40px rgba(0,0,0,.45), inset 0 0 22px rgba(255,255,255,.10)",
                      cursor: "pointer",
                    }}
                    whileHover={{ scale: 1.06 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <FiPlay size={40} />
                  </motion.button>
                </Link>

                <h2
                  className="text-light m-0"
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    fontWeight: 900,
                    fontSize: "clamp(1.8rem,3.5vw,2.6rem)",
                    textShadow: "0 12px 40px rgba(0,0,0,.65)",
                  }}
                >
                  Guarda il nostro mondo in scena
                </h2>
                <p className="text-light" style={{ opacity: 0.9, maxWidth: 820 }}>
                  Trailer, backstage e momenti dal vivo: emozioni in alta definizione.
                </p>

                <div className="d-grid gap-2 d-sm-flex">
                  <Button as={Link} to="/video" size="lg" variant="light" className="position-relative">
                    Vai alla pagina Video
                    <span
                      className="position-absolute top-0 start-0 w-100 h-100"
                      style={{
                        borderRadius: 999,
                        boxShadow: "0 0 0 1px #fff inset, 0 0 24px rgba(255,255,255,.35)",
                      }}
                    />
                  </Button>
                </div>
              </motion.div>
            </Col>
          </Row>
        </Container>
      </section>

      {/* ====== UNISCITI ====== */}
      <section id="unisciti" className="py-5" style={{ background: "linear-gradient(180deg,#0a0a12,#000)" }}>
        <Container>
          <Row className="align-items-center g-4">
            <Col lg={6}>
              <h2
                className="text-light mb-3"
                style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: "clamp(1.6rem,2.6vw,2.2rem)",
                }}
              >
                Unisciti al nostro gruppo WhatsApp
              </h2>
              <p className="text-light" style={{ opacity: 0.9, maxWidth: 720 }}>
                Niente newsletter: ti aggiorniamo direttamente sul nostro canale WhatsApp ufficiale.
                Nuove date, apertura biglietti, dietro le quinte e comunicazioni speciali.
              </p>

              <div className="d-grid gap-2 d-sm-flex mt-3">
                <a
                  href="https://chat.whatsapp.com/LtX78JyizfFFTXfala0BrV"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-success btn-lg"
                >
                  Apri Gruppo WhatsApp
                </a>

                <Button as={Link} to="/contatti" variant="outline-light" size="lg">
                  Contattaci
                </Button>
              </div>

              <div className="text-light mt-2" style={{ opacity: 0.8, fontSize: 14 }}>
                📢 Segui il nostro gruppo ufficiale su WhatsApp per ricevere notizie e anteprime.
              </div>
            </Col>

            <Col lg={6} className="text-center">
              <div
                className="ratio ratio-1x1 rounded-4 overflow-hidden d-inline-flex align-items-center justify-content-center shadow"
                style={{
                  background: "rgba(255,255,255,.05)",
                  border: "1px solid rgba(255,255,255,.12)",
                  width: 320,
                  maxWidth: "90%",
                }}
              >
                <img
                  src="/qr.jpg"
                  alt="QR per unirti al canale WhatsApp"
                  style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "cover" }}
                  onError={(e) => (e.currentTarget.src = "/qr.jpg")}
                />
              </div>
              <small className="d-block mt-2 text-light" style={{ opacity: 0.8 }}>
                Scansiona con il telefono per unirti subito
              </small>
            </Col>
          </Row>
        </Container>
      </section>

      <style>{`
        html, body { overflow-x: hidden; }
        .marquee-mask{ overflow:hidden; position:relative; width:100%; }
        .marquee-track{ display:flex; gap:16px; width:max-content; }
        .spotlight{
          position:absolute;
          inset:0;
          pointer-events:none;
          background: radial-gradient(340px 340px at var(--x, 50%) var(--y, 45%), rgba(255,255,255,0.10), transparent 70%);
          transition:60ms;
        }
        @media (max-width:768px){
          .spotlight{
            background: radial-gradient(260px 260px at 50% 45%, rgba(255,255,255,0.10), transparent 70%);
          }
        }
      `}</style>
    </>
  );
}