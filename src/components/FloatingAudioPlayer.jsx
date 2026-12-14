import { useAudio } from "./AudioProvider";
import { motion } from "framer-motion";
import { FiPause, FiPlay, FiVolume2, FiVolumeX, FiSkipBack, FiSkipForward } from "react-icons/fi";
import { useEffect, useState } from "react";

export default function FloatingAudioPlayer() {
  const audio = useAudio();
  if (!audio) return null;
const [isMobile, setIsMobile] = useState(false);

useEffect(() => {
  const checkMobile = () => setIsMobile(window.innerWidth < 992); // bootstrap lg breakpoint
  checkMobile();
  window.addEventListener("resize", checkMobile);
  return () => window.removeEventListener("resize", checkMobile);
}, []);
if (isMobile) return null;
  return (
    <>
      <DesktopPlayer audio={audio} />
      <MobilePlayer audio={audio} />
    </>
  );
}

function DesktopPlayer({ audio }) {
  return (
    <motion.div
      initial={{ y: 28, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35 }}
      className="position-fixed d-none d-lg-flex"
      style={{
        right: 18,
        bottom: 18,
        zIndex: 1086,
        background: "rgba(255,255,255,.08)",
        border: "1px solid rgba(255,255,255,.14)",
        borderRadius: 18,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        padding: "10px 12px",
        boxShadow: "0 16px 34px rgba(0,0,0,.34)",
        color: "#fff",
        alignItems: "center",
        gap: 8,
        maxWidth: 420,
      }}
      aria-label="Lettore musicale"
    >
      <ControlButton onClick={audio.prev} title="Traccia precedente" variant="ghost">
        <FiSkipBack />
      </ControlButton>

      <ControlButton onClick={audio.toggle} title={audio.playing ? "Pausa" : "Riproduci"} variant="solid">
        {audio.playing ? <FiPause /> : <FiPlay />}
      </ControlButton>

      <ControlButton onClick={audio.next} title="Traccia successiva" variant="ghost">
        <FiSkipForward />
      </ControlButton>

      {audio.current?.title && (
        <span
          className="text-white-75"
          style={{
            marginLeft: 6,
            marginRight: 4,
            maxWidth: 180,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontSize: ".92rem",
          }}
          title={audio.current.title}
        >
          {audio.current.title}
        </span>
      )}

      <ControlButton onClick={audio.toggleMute} title={audio.muted ? "Riattiva audio" : "Muta"} variant="ghost">
        {audio.muted ? <FiVolumeX /> : <FiVolume2 />}
      </ControlButton>

      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={audio.volume}
        onChange={(e) => audio.setVolume(parseFloat(e.target.value))}
        aria-label="Volume"
        style={{ width: 94, accentColor: "#ffffff" }}
      />
    </motion.div>
  );
}

function MobilePlayer({ audio }) {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, delay: 0.08 }}
      className="position-fixed d-lg-none"
      style={{
        right: 16,
        bottom: 18,
        zIndex: 1087,
      }}
      aria-label="Controllo audio mobile"
    >
      <motion.button
        type="button"
        onClick={audio.toggle}
        title={audio.playing ? "Pausa" : "Riproduci"}
        aria-label={audio.playing ? "Pausa" : "Riproduci"}
        whileTap={{ scale: 0.96 }}
        whileHover={{ scale: 1.03 }}
        style={{
          width: 58,
          height: 58,
          borderRadius: 999,
          border: "1px solid rgba(255,255,255,.16)",
          background: "linear-gradient(135deg, rgba(255,255,255,.16), rgba(255,255,255,.08))",
          color: "#fff",
          boxShadow: "0 16px 30px rgba(0,0,0,.34), inset 0 1px 0 rgba(255,255,255,.14)",
          backdropFilter: "blur(16px)",
          WebkitBackdropFilter: "blur(16px)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {audio.playing ? <FiPause size={22} /> : <FiPlay size={22} style={{ marginLeft: 2 }} />}
      </motion.button>
    </motion.div>
  );
}

function ControlButton({ onClick, title, children, variant = "ghost" }) {
  const isSolid = variant === "solid";

  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={title}
      style={{
        width: 38,
        height: 38,
        borderRadius: 999,
        border: isSolid ? "1px solid rgba(255,255,255,.20)" : "1px solid rgba(255,255,255,.12)",
        background: isSolid ? "rgba(255,255,255,.92)" : "rgba(255,255,255,.04)",
        color: isSolid ? "#111" : "#fff",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      className="p-0"
    >
      {children}
    </button>
  );
}
