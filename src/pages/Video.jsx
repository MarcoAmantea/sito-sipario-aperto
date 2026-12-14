import { useEffect, useMemo, useState } from "react";
import { Container, Row, Col, Button, Card, Form, Modal, Badge, Spinner } from "react-bootstrap";
import { motion, AnimatePresence } from "framer-motion";
import { FiPlay, FiSearch } from "react-icons/fi";
import { useConsent } from "../components/ConsentContext";

// URL assoluto verso /public rispettando BASE_URL
const pub = (p) => {
  const base = (import.meta?.env?.BASE_URL || "/").replace(/\/+$/, "/");
  const rel = String(p || "").replace(/^\/+/, "");
  return base + rel;
};

const CHANNEL_URL = "https://www.youtube.com/@sipario_aperto";
const API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
const CHANNEL_HANDLE = import.meta.env.VITE_YOUTUBE_HANDLE || "@sipario_aperto";

function normalizeTitle(title = "") {
  return String(title)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['"`’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const customCoversByTitle = {
  [normalizeTitle("'O Miedeco d' 'e Pazze")]: "covers/medico-pazzi.jpg",
  [normalizeTitle("Le Voci Di Dentro")]: "covers/voci.jpg",
  [normalizeTitle("Trailer Le Voci Di Dentro")]: "covers/voci.jpg",
  [normalizeTitle("Miseria e nobiltà")]: "covers/miseria.jpg",
  [normalizeTitle("La Commedia del Re Buffone e del Buffone Re")]: "covers/buffone.jpeg",
  [normalizeTitle("Otello")]: "covers/otello.jpg",
  [normalizeTitle("Amleto")]: "covers/amleto.jpg",
  [normalizeTitle("Presentazione Rassegna 2024/2025")]: "covers/fallback.jpg",
  [normalizeTitle("Morte di Carnevale")]: "covers/carnevale.jpg",
};

const forcedTagsByTitle = {
  [normalizeTitle("'O miedeco d''e pazze - Compagnia Teatrale Sipario Aperto")]: ["commedia", "napoli"],
  [normalizeTitle("Le Voci Di Dentro")]: ["commedia", "napoli"],
  [normalizeTitle("🎭 Trailer ufficiale – Le voci di dentro di Eduardo De Filippo 🎭")]: ["trailer", "napoli"],
  [normalizeTitle("Miseria e nobiltà")]: ["commedia", "napoli"],
  [normalizeTitle("\"La commedia del Re Buffone e del buffone Re\" - Compagnia Teatrale Sipario Aperto")]: ["commedia", "napoli"],
  [normalizeTitle("Otello")]: ["tragedia"],
  [normalizeTitle("Amleto")]: ["tragedia"],
  [normalizeTitle("Presentazione Rassegna Teatrale 2024/2025")]: ["stagione"],
  [normalizeTitle("Morte di Carnevale")]: ["commedia", "napoli"],
};

function inferTags(title = "", description = "") {
  const text = `${title} ${description}`.toLowerCase();
  const tags = [];

  if (text.includes("trailer")) tags.push("trailer");
  if (text.includes("rassegna") || text.includes("stagione")) tags.push("stagione");

  if (
    text.includes("napoli") ||
    text.includes("napolet") ||
    text.includes("eduardo") ||
    text.includes("scarpetta") ||
    text.includes("viviani")
  ) {
    tags.push("napoli");
  }

  if (text.includes("otello") || text.includes("amleto") || text.includes("traged")) {
    tags.push("tragedia");
  }

  if (!tags.includes("tragedia")) tags.push("commedia");

  return [...new Set(tags)];
}

function getTags(title = "", description = "") {
  const normalized = normalizeTitle(title);
  if (forcedTagsByTitle[normalized]) {
    return forcedTagsByTitle[normalized];
  }
  return inferTags(title, description);
}

function getCover(title = "", ytThumb = "") {
  const normalized = normalizeTitle(title);
  return customCoversByTitle[normalized] || ytThumb || pub("covers/fallback.jpg");
}

async function getUploadsPlaylistId() {
  const url = new URL("https://www.googleapis.com/youtube/v3/channels");
  url.searchParams.set("part", "contentDetails");
  url.searchParams.set("forHandle", CHANNEL_HANDLE);
  url.searchParams.set("key", API_KEY);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error("Impossibile leggere il canale YouTube");
  const data = await res.json();

  const uploadsId = data?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsId) throw new Error("Playlist upload del canale non trovata");

  return uploadsId;
}

async function getAllPlaylistVideos(playlistId) {
  let pageToken = "";
  let all = [];

  do {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "snippet,contentDetails");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("key", API_KEY);
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error("Impossibile leggere i video del canale");
    const data = await res.json();

    const items = (data.items || [])
      .filter((item) => item?.snippet?.resourceId?.videoId)
      .map((item) => {
        const videoId = item.snippet.resourceId.videoId;
        const title = item.snippet.title || "Video";
        const description = item.snippet.description || "";
        const ytThumb =
          item?.snippet?.thumbnails?.maxres?.url ||
          item?.snippet?.thumbnails?.standard?.url ||
          item?.snippet?.thumbnails?.high?.url ||
          item?.snippet?.thumbnails?.medium?.url ||
          item?.snippet?.thumbnails?.default?.url ||
          "";

        return {
          id: videoId,
          title,
          description,
          cover: getCover(title, ytThumb),
          tags: getTags(title, description),
          publishedAt: item?.snippet?.publishedAt || null,
        };
      });

    all = [...all, ...items];
    pageToken = data.nextPageToken || "";
  } while (pageToken);

  return all;
}

function MediaBox({ src, alt, onPlay }) {
  const isLocal = src && !/^https?:\/\//i.test(src);
  const url = isLocal ? pub(src) : (src || pub("covers/fallback.jpg"));

  return (
    <div
      className="position-relative overflow-hidden"
      style={{
        paddingBottom: "56.25%",
        background: "#0b0b12",
        borderBottom: "1px solid rgba(255,255,255,.12)",
      }}
    >
      <img
        src={url}
        alt={alt}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.src = pub("covers/fallback.jpg");
        }}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
          backgroundColor: "#000",
        }}
      />
      <motion.button
        type="button"
        onClick={onPlay}
        className="play-btn position-absolute top-50 start-50 translate-middle"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.96 }}
        aria-label={`Riproduci ${alt}`}
      >
        <span className="pulse" />
        <FiPlay className="icon" />
        <span className="label d-none d-sm-inline">Riproduci</span>
      </motion.button>
    </div>
  );
}

function truncateWords(text = "", maxWords = 22) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const words = clean.split(" ");
  if (words.length <= maxWords) return clean;
  return words.slice(0, maxWords).join(" ") + "…";
}

function ExpandableText({ text, maxWords = 22 }) {
  const [expanded, setExpanded] = useState(false);

  const cleanText = String(text || "").replace(/\s+/g, " ").trim();
  const words = cleanText ? cleanText.split(" ") : [];
  const isLong = words.length > maxWords;

  if (!cleanText) {
    return (
      <p className="video-desc mb-0">
        Guarda il video sul canale YouTube di Sipario Aperto.
      </p>
    );
  }

  return (
    <div className="video-desc-wrap">
      <p className="video-desc mb-0">
        {expanded || !isLong ? cleanText : truncateWords(cleanText, maxWords)}
      </p>

      {isLong && (
        <button
          type="button"
          className="show-more-btn"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          {expanded ? "Mostra meno" : "Mostra di più"}
        </button>
      )}
    </div>
  );
}

export default function Video() {
  const { consent, savePartial } = useConsent();

  const [allVideos, setAllVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadVideos() {
      try {
        setLoadingVideos(true);
        setLoadError("");

        const uploadsId = await getUploadsPlaylistId();
        const videos = await getAllPlaylistVideos(uploadsId);

        if (!mounted) return;

        videos.sort((a, b) => {
          const da = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
          const db = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
          return db - da;
        });

        setAllVideos(videos);
      } catch (err) {
        if (!mounted) return;
        setLoadError(err?.message || "Errore nel caricamento dei video");
      } finally {
        if (mounted) setLoadingVideos(false);
      }
    }

    loadVideos();

    return () => {
      mounted = false;
    };
  }, []);

  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("tutti");

  const tags = useMemo(() => {
    const dynamicTags = new Set(["tutti"]);
    allVideos.forEach((v) => (v.tags || []).forEach((t) => dynamicTags.add(t)));
    return [...dynamicTags];
  }, [allVideos]);

  const videosFiltered = useMemo(() => {
    return allVideos.filter((v) => {
      const q = query.toLowerCase().trim();
      const inTitle = v.title.toLowerCase().includes(q);
      const inDesc = v.description.toLowerCase().includes(q);
      const matchQ = !q || inTitle || inDesc;
      const matchTag = activeTag === "tutti" || v.tags?.includes(activeTag);
      return matchQ && matchTag;
    });
  }, [allVideos, query, activeTag]);

  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(null);

  const play = (v) => {
    setCurrent(v);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setTimeout(() => setCurrent(null), 200);
  };

  return (
    <main style={{ background: "linear-gradient(180deg,#000,#0b0b12)" }}>
      <section
        className="position-relative"
        style={{ minHeight: "58vh", overflow: "hidden", paddingTop: 72 }}
      >
        <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
          <img
            src={pub("video.png")}
            alt="Video Sipario Aperto"
            className="w-100 h-100"
            style={{ objectFit: "cover", opacity: 0.58 }}
            onError={(e) => (e.currentTarget.src = "https://picsum.photos/1600/900?blur=2")}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(140% 80% at 50% 20%, rgba(255,255,255,.08), rgba(0,0,0,.86))",
            }}
          />
        </div>

        <Container
          style={{ position: "relative", zIndex: 2 }}
          className="h-100 d-flex align-items-center text-center"
        >
          <div className="w-100">
            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8 }}
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "clamp(2rem,5vw,3rem)",
                color: "#fff",
              }}
            >
              I nostri video
            </motion.h1>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.8 }}
              className="mx-auto"
              style={{ maxWidth: 880, color: "#fff", opacity: 0.9 }}
            >
              Tutti gli ultimi video del canale <strong>Sipario Aperto</strong>, caricati in
              automatico.
            </motion.p>

            <div className="d-flex justify-content-center gap-2 mt-3 hero-cta">
              <Button
                size="lg"
                variant="light"
                as="a"
                href={CHANNEL_URL}
                target="_blank"
                rel="noreferrer"
              >
                Iscriviti al canale Youtube
              </Button>

              {!!allVideos[0] && (
                <Button
                  size="lg"
                  variant="outline-light"
                  onClick={() => play(allVideos[0])}
                >
                  Guarda l’ultimo video
                </Button>
              )}
            </div>
          </div>
        </Container>
      </section>

      <section
        className="py-4"
        style={{ background: "linear-gradient(180deg,#0b0b12,#0f0f22)" }}
      >
        <Container>
          <div className="d-flex flex-column flex-md-row gap-2 align-items-stretch align-items-md-center justify-content-between">
            <Form className="flex-grow-1">
              <div className="position-relative">
                <FiSearch
                  style={{ position: "absolute", left: 12, top: 10, opacity: 0.75 }}
                />
                <Form.Control
                  type="search"
                  placeholder="Cerca un video"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  style={{
                    paddingLeft: 38,
                    background: "rgba(255,255,255,.05)",
                    color: "#fff",
                    border: "1px solid rgba(255,255,255,.12)",
                  }}
                />
              </div>
            </Form>

            <div className="d-flex flex-wrap gap-2 mt-2 mt-md-0">
              {tags.map((t) => (
                <Badge
                  key={t}
                  bg={activeTag === t ? "light" : "secondary"}
                  text={activeTag === t ? "dark" : "light"}
                  style={{ cursor: "pointer" }}
                  onClick={() => setActiveTag(t)}
                >
                  {t}
                </Badge>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section
        className="py-5"
        style={{ background: "linear-gradient(180deg,#0f0f22,#0a0a12)" }}
      >
        <Container>
          {loadingVideos && (
            <div className="text-center text-light py-5">
              <Spinner animation="border" />
              <p className="mt-3 mb-0">Caricamento video…</p>
            </div>
          )}

          {!loadingVideos && loadError && (
            <div className="text-center text-light py-5">
              <p className="mb-0">{loadError}</p>
            </div>
          )}

          {!loadingVideos && !loadError && (
            <>
              <Row className="g-3 g-md-4">
                {videosFiltered.map((v, i) => (
                  <Col sm={6} lg={4} key={v.id + i}>
                    <motion.div whileHover={{ y: -4 }}>
                      <Card
                        className="h-100 shadow-sm"
                        style={{
                          background: "rgba(255,255,255,.05)",
                          color: "#fff",
                          border: "1px solid rgba(255,255,255,.12)",
                        }}
                      >
                        <MediaBox src={v.cover} alt={v.title} onPlay={() => play(v)} />

                        <Card.Body className="d-flex flex-column">
                          <Card.Title className="mb-2" style={{ fontSize: "1rem" }}>
                            {v.title}
                          </Card.Title>

                          <ExpandableText text={v.description} maxWords={22} />

                          <div className="d-flex gap-1 flex-wrap mt-3 mt-auto">
                            {v.tags?.map((tag) => (
                              <Badge key={tag} bg="secondary">
                                {tag}
                              </Badge>
                            ))}
                          </div>
                        </Card.Body>
                      </Card>
                    </motion.div>
                  </Col>
                ))}
              </Row>

              {videosFiltered.length === 0 && (
                <p className="text-center text-light mt-4" style={{ opacity: 0.8 }}>
                  Nessun risultato: prova a cambiare tag o ricerca.
                </p>
              )}
            </>
          )}
        </Container>
      </section>

      <AnimatePresence>
        {open && (
          <Modal
            show
            onHide={close}
            centered
            size="lg"
            contentClassName="bg-dark text-light"
            backdropClassName="backdrop-blur"
          >
            <Modal.Header closeButton closeVariant="white">
              <Modal.Title>{current?.title || "Video"}</Modal.Title>
            </Modal.Header>

            <Modal.Body>
              <div className="position-relative" style={{ paddingBottom: "56.25%" }}>
                {!consent.youtube ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "grid",
                      placeItems: "center",
                      background: "linear-gradient(180deg,#0b0b12,#12121a)",
                      border: "1px solid rgba(255,255,255,.12)",
                    }}
                  >
                    <div className="text-center px-3">
                      <p className="mb-3" style={{ opacity: 0.9 }}>
                        Per riprodurre il video abilita i cookie di YouTube.
                      </p>
                      <button
                        className="btn btn-light"
                        onClick={() => savePartial({ youtube: true })}
                      >
                        Abilita e riproduci
                      </button>
                    </div>
                  </div>
                ) : (
                  current && (
                    <iframe
                      src={`https://www.youtube.com/embed/${current.id}?autoplay=1&rel=0`}
                      title={current.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        border: 0,
                      }}
                    />
                  )
                )}
              </div>
            </Modal.Body>
          </Modal>
        )}
      </AnimatePresence>

      <style>{`
        .backdrop-blur { backdrop-filter: blur(6px); }

        .hero-cta .btn { min-width: 220px; }

        @media (max-width: 576px) {
          .hero-cta {
            flex-direction: column;
            padding-inline: 16px;
          }
          .hero-cta .btn {
            width: 100%;
            padding: .95rem 1.1rem;
            font-size: 1rem;
          }
        }

        .video-desc-wrap {
          display: flex;
          flex-direction: column;
          gap: 8px;
          min-height: 120px;
        }

        .video-desc {
          font-size: .94rem;
          line-height: 1.65;
          opacity: .88;
          color: rgba(255,255,255,.92);
          margin: 0;
        }

        .show-more-btn {
          align-self: flex-start;
          padding: 0;
          border: 0;
          background: transparent;
          color: #ffffff;
          font-size: .86rem;
          font-weight: 700;
          letter-spacing: .2px;
          opacity: .9;
          transition: opacity .2s ease, transform .2s ease, color .2s ease;
        }

        .show-more-btn:hover {
          opacity: 1;
          transform: translateY(-1px);
          color: #fff;
          text-decoration: underline;
        }

        .show-more-btn:focus-visible {
          outline: 2px solid rgba(255,255,255,.9);
          outline-offset: 4px;
          border-radius: 6px;
        }

        .play-btn {
          position: absolute;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 10px 16px 10px 12px;
          border: none;
          border-radius: 999px;
          cursor: pointer;
          color: #0b0b12;
          background: linear-gradient(180deg,#ffffff,#eaeaea);
          box-shadow: 0 10px 30px rgba(0,0,0,.35), 0 0 0 1px rgba(255,255,255,.45) inset;
          transition: box-shadow .2s ease, transform .2s ease;
        }

        .play-btn .icon {
          width: 20px;
          height: 20px;
        }

        .play-btn .label {
          font-weight: 600;
          letter-spacing: .2px;
          color: #111;
        }

        .play-btn .pulse {
          position: absolute;
          inset: -6px;
          border-radius: 999px;
          background: radial-gradient(60% 60% at 50% 50%, rgba(255,255,255,.55), rgba(255,255,255,0));
          filter: blur(6px);
          animation: pulse 2.2s ease-in-out infinite;
          pointer-events: none;
        }

        .play-btn:focus-visible {
          outline: 2px solid #fff;
          outline-offset: 3px;
        }

        .play-btn:hover {
          box-shadow: 0 14px 40px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.6) inset;
        }

        @keyframes pulse {
          0%,100% { opacity: .55; transform: scale(.98) }
          50% { opacity: .9; transform: scale(1.02) }
        }

        @media (max-width: 576px) {
          .play-btn {
            padding: 12px;
            gap: 0;
          }
          .play-btn .label {
            display: none !important;
          }
          .play-btn .icon {
            width: 22px;
            height: 22px;
          }
        }
      `}</style>
    </main>
  );
}