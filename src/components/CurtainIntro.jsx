import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

/**
 * CurtainIntro — Ultra dinamico con LOGO circolare + frase d'impatto
 * - Mantiene la logica originaria: variants, timing, onAnimationComplete (niente rotture).
 * - Logo “premium” (cornice 3D, glow, anello rotante, riflessi) + interazioni hover/touch.
 * - Frase di impatto sotto il logo (shimmer + ingresso morbido), poi il bottone.
 * - Particelle scenografiche in puro CSS (non interferiscono con Framer).
 * - Totalmente responsive (clamp e media query).
 */

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function CurtainIntro({
  showOnce = true,
  storageKey = "curtainSeen",
  // titolo rimosso: usiamo logo + tagline
  ctaLabel = "Entra",
  logoSrc = "/logo.png",
  logoAlt = "Logo",
  tagline = "Dove l’emozione incontra il palco.",
  onEnter,
}) {
  const [visible, setVisible] = useState(() => {
    if (!showOnce) return true;
    try {
      return localStorage.getItem(storageKey) !== "1";
    } catch {
      return true;
    }
  });
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    if (visible) document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [visible]);

  const handleEnter = () => {
    if (typeof onEnter === "function") onEnter();
    if (prefersReducedMotion) {
      if (showOnce) localStorage.setItem(storageKey, "1");
      setVisible(false);
      return;
    }
    setOpening(true);
  };

  const handleAnimationComplete = () => {
    if (opening) {
      if (showOnce) localStorage.setItem(storageKey, "1");
      setVisible(false);
    }
  };

  if (!visible) return null;

  // === Variants ORIGINALI (immutate) ===
  const leftVariants = {
    initial: { x: 0 },
    open: { x: "-110%", transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1] } }
  };
  const rightVariants = {
    initial: { x: 0 },
    open: { x: "110%", transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1] } }
  };
  const bgVariants = {
    initial: { opacity: 1 },
    open: { opacity: 0, transition: { duration: 0.6, ease: "easeOut", delay: 0.5 } }
  };

  // === Restyling teli (solo look, zero logica) ===
  const curtainLook =
    [
      "repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 2px, rgba(255,255,255,0.0) 2px 36px)",
      "repeating-linear-gradient(90deg, rgba(0,0,0,0.55) 0 8px, rgba(0,0,0,0.25) 8px 28px, rgba(0,0,0,0.55) 28px 36px)",
      "linear-gradient(90deg, rgba(0,0,0,0.65), rgba(0,0,0,0.0) 30%, rgba(0,0,0,0.0) 70%, rgba(0,0,0,0.65))",
      "linear-gradient(180deg,#5a0000 0%, #7a0000 40%, #4a0000 100%)"
    ].join(",");

  return (
    <AnimatePresence>
      <motion.div
        key="curtain"
        className="curtain-root"
        initial="initial"
        animate={opening ? "open" : "initial"}
        exit={{ opacity: 0 }}
        onAnimationComplete={handleAnimationComplete}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          pointerEvents: opening ? "none" : "auto",
          overflow: "hidden"
        }}
        role="dialog"
        aria-label="Sipario"
      >
        {/* Fondale */}
        <motion.div
          variants={bgVariants}
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(1200px 600px at 50% 20%, rgba(255,255,255,0.08), transparent 60%), linear-gradient(180deg,#000 0%, #111 70%, #000 100%)"
          }}
        />
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(60% 80% at 50% 100%, rgba(0,0,0,0.6), rgba(0,0,0,0))",
            pointerEvents: "none"
          }}
        />

        {/* Particelle scenografiche (puro CSS) */}
        <div className="sparkles" aria-hidden />

        {/* Sipario sinistro */}
        <motion.div
          variants={leftVariants}
          style={{
            position: "absolute",
            left: 0, top: 0, bottom: 0,
            width: "55%", minWidth: 320,
            background: curtainLook,
            boxShadow: "12px 0 38px rgba(0,0,0,0.7)"
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute", inset: 0,
              background:
                "linear-gradient(100deg, rgba(255,255,255,0.10), rgba(255,255,255,0) 35%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.35))",
              mixBlendMode: "screen"
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: 0, right: 0, bottom: 0, height: 10,
              background: "linear-gradient(180deg, rgba(0,0,0,0.8), rgba(0,0,0,0))"
            }}
          />
        </motion.div>

        {/* Sipario destro */}
        <motion.div
          variants={rightVariants}
          style={{
            position: "absolute",
            right: 0, top: 0, bottom: 0,
            width: "55%", minWidth: 320,
            background: curtainLook,
            boxShadow: "-12px 0 38px rgba(0,0,0,0.7)"
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute", inset: 0,
              background:
                "linear-gradient(260deg, rgba(255,255,255,0.10), rgba(255,255,255,0) 35%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.35))",
              mixBlendMode: "screen"
            }}
          />
          <div
            aria-hidden
            style={{
              position: "absolute",
              left: 0, right: 0, bottom: 0, height: 10,
              background: "linear-gradient(180deg, rgba(0,0,0,0.8), rgba(0,0,0,0))"
            }}
          />
        </motion.div>

        {/* Centro: LOGO + FRASE + CTA */}
        <motion.div
          className="curtain-center"
          style={{
            position: "relative",
            zIndex: 2,
            height: "100%",
            display: "grid",
            placeItems: "center",
            textAlign: "center",
            color: "#fff",
            padding: 24
          }}
          initial={{ opacity: 1 }}
          animate={opening ? { opacity: 0 } : { opacity: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <div className="hero" role="group" aria-label="Logo e azione d'ingresso">
            {/* Cornice 3D + glow */}
            <div className="logo-wrap">
              <span className="ring ring--outer" aria-hidden />
              <span className="ring ring--inner" aria-hidden />
              <span className="ring ring--spin"  aria-hidden />
              <img src={logoSrc} alt={logoAlt} className="hero__logo" draggable="false" />
              <span className="hero__gloss" aria-hidden />
            </div>

            {/* Frase di impatto */}
            <p className="tagline" aria-live="polite">
              {tagline}
            </p>

            {/* CTA */}
            <button onClick={handleEnter} className="btn btn-light btn-lg hero__cta" autoFocus>
              {ctaLabel}
              <span className="hero__ring" aria-hidden />
            </button>
          </div>
        </motion.div>

        {/* CSS responsivo + animazioni */}
        <style>{`
          .hero{
            position: relative;
            display: grid;
            gap: clamp(0.8rem, 2.5vw, 1.2rem);
            place-items: center;
            isolation: isolate;
            padding-inline: 0.5rem;
          }

          /* —— LOGO “premium” —— */
          .logo-wrap{
            position: relative;
            width: clamp(120px, 26vw, 200px);
            height: clamp(120px, 26vw, 200px);
            display: grid;
            place-items: center;
            perspective: 1000px;
            transform-style: preserve-3d;
          }
          .hero__logo{
            width: 100%; height: 100%;
            border-radius: 50%;
            object-fit: cover;
            box-shadow:
              0 18px 60px rgba(0,0,0,0.55),
              0 0 0 2px rgba(255,255,255,0.12) inset;
            transform: translateZ(2px);
          }
          /* riflesso vetroso */
          .hero__gloss{
            position:absolute; inset: 0;
            border-radius: 50%;
            background:
              linear-gradient(150deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0) 45%),
              radial-gradient(70% 50% at 50% 0%, rgba(255,255,255,0.16), rgba(255,255,255,0) 60%);
            mask-image: radial-gradient(68% 68% at 50% 50%, #000 60%, transparent 62%);
            pointer-events:none;
            mix-blend-mode: screen;
          }

          /* anelli luminosi */
          .ring{
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
          }
          .ring--outer{
            inset: -18%;
            background:
              radial-gradient(closest-side, rgba(255,80,80,0.5), rgba(255,80,80,0) 65%),
              radial-gradient(closest-side, rgba(255,255,255,0.16), rgba(255,255,255,0) 70%);
            filter: blur(14px);
            animation: haloPulse 3.6s ease-in-out infinite;
            z-index: -2;
          }
          .ring--inner{
            inset: -6%;
            box-shadow:
              0 0 0 2px rgba(255,255,255,0.22) inset,
              0 0 30px rgba(255,70,70,0.5);
            z-index: -1;
          }
          .ring--spin{
            inset: -10%;
            border: 2px solid rgba(255,255,255,0.25);
            border-top-color: rgba(255,255,255,0.7);
            animation: spin 6s linear infinite;
            mix-blend-mode: screen;
          }
          .logo-wrap:hover .ring--spin{ animation-duration: 3.5s; }
          .logo-wrap:hover{ transform: rotateX(6deg) rotateY(-6deg) scale(1.02); }

          /* —— FRASE DI IMPATTO —— */
          .tagline{
            margin: 0;
            max-width: min(90vw, 720px);
            font-size: clamp(1rem, 2.4vw, 1.35rem);
            line-height: 1.25;
            letter-spacing: 0.02em;
            background: linear-gradient(90deg, #ffffff, #ffd3d3, #ffffff);
            background-size: 200% 100%;
            -webkit-background-clip: text;
            color: transparent;
            text-shadow: 0 8px 28px rgba(0,0,0,0.55);
            animation: shimmer 4.5s linear infinite;
            filter: drop-shadow(0 0 12px rgba(255,255,255,0.08));
          }

          /* —— CTA —— */
          .hero__cta{
            position: relative;
            border-radius: 999px;
            padding: 10px 22px;
            box-shadow:
              0 10px 30px rgba(0,0,0,0.45),
              inset 0 0 22px rgba(255,255,255,0.08);
            overflow: hidden;
            transition: transform .15s ease;
          }
          .hero__cta:hover{ transform: translateY(-1px) scale(1.02); }
          .hero__cta:active{ transform: translateY(0); }
          .hero__ring{
            position:absolute; inset: 0;
            border-radius: 999px;
            box-shadow: 0 0 0 1px #fff inset, 0 0 24px rgba(255,255,255,0.35);
            pointer-events:none;
          }
          .hero__cta::after{
            content:""; position:absolute; inset:0;
            background: radial-gradient(40% 60% at 10% 50%, rgba(255,255,255,0.25), transparent 60%);
            opacity: 0; transform: scale(0.9);
            transition: opacity .25s ease, transform .25s ease;
          }
          .hero__cta:hover::after{ opacity: 1; transform: scale(1); }

          /* —— PARTICELLE —— */
          .sparkles{
            position:absolute; inset:0; overflow:hidden; z-index:1; pointer-events:none;
            background:
              radial-gradient(2px 2px at 20% 30%, rgba(255,255,255,0.35), rgba(255,255,255,0) 70%),
              radial-gradient(2px 2px at 70% 60%, rgba(255,200,200,0.35), rgba(255,255,255,0) 70%),
              radial-gradient(2px 2px at 40% 80%, rgba(255,255,255,0.35), rgba(255,255,255,0) 70%);
            animation: sparkleDrift 8s linear infinite;
          }
          .sparkles::before,
          .sparkles::after{
            content:""; position:absolute; inset:-20%;
            background:
              radial-gradient(2px 2px at 30% 20%, rgba(255,255,255,0.35), rgba(255,255,255,0) 70%),
              radial-gradient(2px 2px at 80% 70%, rgba(255,200,200,0.35), rgba(255,255,255,0) 70%),
              radial-gradient(2px 2px at 60% 40%, rgba(255,255,255,0.35), rgba(255,255,255,0) 70%);
            animation: sparkleDrift 10s linear infinite reverse;
          }
          .sparkles::after{
            animation-duration: 12s;
            opacity: .8;
          }

          /* —— KEYFRAMES —— */
          @keyframes haloPulse{
            0%,100%{ transform: scale(1); opacity: .95; }
            50%    { transform: scale(1.06); opacity: 1; }
          }
          @keyframes spin{
            from { transform: rotate(0deg); }
            to   { transform: rotate(360deg); }
          }
          @keyframes shimmer{
            0% { background-position: 0% 50%; }
            100% { background-position: 200% 50%; }
          }
          @keyframes sparkleDrift{
            0%  { transform: translateY(0) translateX(0);    opacity: .9; }
            50% { transform: translateY(-10px) translateX(4px); opacity: .7; }
            100%{ transform: translateY(0) translateX(0);    opacity: .9; }
          }

          /* —— MOBILE —— */
          @media (max-width: 768px){
            .curtain-root div[style*="width: 55%"] { min-width: 50vw !important; }
            .hero{ gap: .9rem; }
          }
        `}</style>
      </motion.div>
    </AnimatePresence>
  );
}
