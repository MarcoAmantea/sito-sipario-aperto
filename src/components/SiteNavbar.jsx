import { useEffect, useState } from "react";
import { Navbar, Container, Nav } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";
import { motion, useScroll, useSpring, useMotionValue, useTransform } from "framer-motion";
import { FiArrowUpRight } from "react-icons/fi";
import { FaTicketAlt } from "react-icons/fa";
import { MdConfirmationNumber } from "react-icons/md";

const BOOKING_URL = "https://booking.teatrolalocandina.it/";

export default function SiteNavbar() {
  const { pathname } = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [navH, setNavH] = useState(64);

  const { scrollYProgress } = useScroll();
  const progressX = useSpring(scrollYProgress, { stiffness: 140, damping: 24, mass: 0.2 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (pathname === "/") window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname]);

  useEffect(() => {
    const el = document.querySelector(".navbar.fixed-top");
    if (!el) {
      setNavH(64);
      return;
    }

    const apply = () => setNavH(el.offsetHeight || 64);
    apply();

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(apply);
      ro.observe(el);
      return () => ro.disconnect();
    }

    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  const glass = {
    background: scrolled
      ? "rgba(8,8,8,.82)"
      : "linear-gradient(180deg, rgba(8,8,8,.94), rgba(8,8,8,.40))",
    WebkitBackdropFilter: "blur(12px)",
    backdropFilter: "blur(12px)",
    borderBottom: "1px solid rgba(255,255,255,.10)",
    boxShadow: scrolled ? "0 12px 36px rgba(0,0,0,.42)" : "0 8px 22px rgba(0,0,0,.28)",
    transition: "background .25s ease, box-shadow .25s ease, border-color .25s ease",
  };

  const handleNavClick = (opts = { toTop: false }) => () => {
    if (opts.toTop) window.scrollTo({ top: 0, behavior: "smooth" });
    if (expanded) setExpanded(false);
  };

  const mvX = useMotionValue(0);
  const mvY = useMotionValue(0);
  const rotateX = useTransform(mvY, [-40, 40], [7, -7]);
  const rotateY = useTransform(mvX, [-60, 60], [-9, 9]);

  const onLogoMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    mvX.set(e.clientX - (r.left + r.width / 2));
    mvY.set(e.clientY - (r.top + r.height / 2));
  };

  const onLogoLeave = () => {
    mvX.set(0);
    mvY.set(0);
  };

  return (
    <>
      <Navbar fixed="top" expand="lg" variant="dark" style={glass} expanded={expanded} onToggle={setExpanded}>
        <motion.div
          aria-hidden
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 2,
            transformOrigin: "0% 50%",
            scaleX: progressX,
            background: "linear-gradient(90deg, rgba(255,255,255,.92), rgba(255,255,255,.28))",
          }}
        />

        <div
          aria-hidden
          className="position-absolute w-100"
          style={{
            inset: "-46% -20% auto -20%",
            height: "70vh",
            background: "radial-gradient(closest-side, rgba(255,255,255,.10), rgba(255,255,255,0))",
            filter: "blur(34px)",
            pointerEvents: "none",
          }}
        />

        <Container>
          <Navbar.Brand
            as={Link}
            to="/"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              if (expanded) setExpanded(false);
            }}
            className="d-flex align-items-center gap-2 fw-bold position-relative"
            style={{ zIndex: 2 }}
          >
            <div style={{ perspective: 700 }}>
              <motion.div
                onMouseMove={onLogoMove}
                onMouseLeave={onLogoLeave}
                style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                className="position-relative"
              >
                <motion.span
                  aria-hidden
                  className="position-absolute"
                  style={{
                    left: -10,
                    top: -10,
                    width: 62,
                    height: 62,
                    borderRadius: 999,
                    background: "radial-gradient(closest-side, rgba(255,255,255,.25), rgba(255,255,255,0))",
                    filter: "blur(10px)",
                    pointerEvents: "none",
                    transform: "translateZ(-1px)",
                  }}
                  animate={{ opacity: [0.6, 1, 0.6], scale: [1, 1.06, 1] }}
                  transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.img
                  src="/logo-sipario.jpg"
                  alt="Sipario Aperto"
                  height={38}
                  style={{ display: "block", borderRadius: 10 }}
                  animate={{ scale: scrolled ? 0.96 : 1, opacity: scrolled ? 0.95 : 1 }}
                  transition={{ duration: 0.2 }}
                />
              </motion.div>
            </div>

            <span className="d-none d-sm-inline position-relative">
              <span>Sipario Aperto</span>
              <motion.span
                aria-hidden
                className="position-absolute"
                initial={{ x: "-120%" }}
                animate={{ x: ["-120%", "140%"] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: "linear" }}
                style={{
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: 60,
                  background:
                    "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.35), rgba(255,255,255,0))",
                  WebkitMaskImage: "linear-gradient(#000, #000)",
                  opacity: 0.4,
                }}
              />
            </span>
          </Navbar.Brand>

          

          <Navbar.Toggle
            aria-controls="mainNav"
            className="border-0"
            style={{ zIndex: 2, boxShadow: "0 6px 18px rgba(0,0,0,.30)", borderRadius: 10 }}
          />

          <Navbar.Collapse id="mainNav">
            <Nav className="ms-auto align-items-lg-center gap-lg-2">
              <AnimatedNavLink to="/" active={pathname === "/"} onClick={handleNavClick({ toTop: true })} label="Home" />
              <AnimatedNavLink to="/chi-siamo" active={pathname === "/chi-siamo"} onClick={handleNavClick()} label="Chi siamo" />
              <AnimatedNavLink to="/calendario" active={pathname === "/calendario"} onClick={handleNavClick()} label="Programmazione" />
              <AnimatedNavLink to="/video" active={pathname === "/video"} onClick={handleNavClick()} label="Video" />
              <AnimatedNavLink to="/contatti" active={pathname === "/contatti"} onClick={handleNavClick()} label="Contatti" />
              <div className="d-none d-lg-flex align-items-center ms-lg-2">
  <DesktopBookingLink />
</div>

              <div className="d-lg-none w-100 pt-2 pb-1">
                <BookingMenuCta onClick={() => setExpanded(false)} />
              </div>
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>

      <MobileFloatingBookingButton />
      <div aria-hidden="true" style={{ height: navH }} />
    </>
  );
}

function AnimatedNavLink({ to, label, active, onClick }) {
  return (
    <Nav.Link
      as={Link}
      to={to}
      onClick={onClick}
      active={active}
      className="px-2 py-2 position-relative navlink-anim text-white"
      style={{ borderRadius: 10, transition: "background .2s ease, color .2s ease" }}
    >
      <span className="position-relative d-inline-block">
        {label}
        <motion.span
          className="nav-underline"
          initial={false}
          animate={{ scaleX: active ? 1 : 0 }}
          whileHover={{ scaleX: 1 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: -2,
            height: 2,
            transformOrigin: "0% 50%",
            background: "linear-gradient(90deg, rgba(255,255,255,.92), rgba(255,255,255,.36))",
            borderRadius: 2,
          }}
        />
      </span>

      <motion.span
        aria-hidden
        className="position-absolute"
        style={{
          inset: 0,
          borderRadius: 10,
          background: "rgba(255,255,255,.05)",
          opacity: 0,
        }}
        whileHover={{ opacity: 1 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
      />
    </Nav.Link>
  );
}

function DesktopBookingLink() {
  return (
    <motion.a
      href={BOOKING_URL}
      target="_blank"
      rel="noopener noreferrer"
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "0.56rem 0.82rem",
        borderRadius: 999,
        textDecoration: "none",
        color: "rgba(255,255,255,.96)",
        fontWeight: 700,
        fontSize: ".92rem",
        letterSpacing: ".01em",
        background: "rgba(255,255,255,.06)",
        border: "1px solid rgba(255,255,255,.12)",
        boxShadow: "0 8px 22px rgba(0,0,0,.20)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
      aria-label="Apri il sito per prenotare i biglietti online"
    >
      <span
        style={{
          width: 26,
          height: 26,
          borderRadius: 999,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "rgba(255,255,255,.08)",
          border: "1px solid rgba(255,255,255,.10)",
          flexShrink: 0,
        }}
      >
        <FaTicketAlt size={14} />
      </span>
      <span>Biglietti online</span>
      <FiArrowUpRight size={15} style={{ opacity: 0.88 }} />
    </motion.a>
  );
}

function BookingMenuCta({ onClick }) {
  return (
    <motion.a
      href={BOOKING_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.98 }}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        minHeight: 56,
        width: "100%",
        padding: "0.95rem 1rem",
        borderRadius: 18,
        textDecoration: "none",
        color: "#fff",
        background: "linear-gradient(135deg, rgba(255,255,255,.18), rgba(255,255,255,.08))",
        border: "1px solid rgba(255,255,255,.14)",
        boxShadow: "0 16px 34px rgba(0,0,0,.28)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      <span className="d-inline-flex align-items-center gap-3">
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 999,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(255,255,255,.11)",
            border: "1px solid rgba(255,255,255,.12)",
            flexShrink: 0,
          }}
        >
          <FaTicketAlt size={18} />
        </span>
        <span style={{ display: "grid", lineHeight: 1.05 }}>
          <span style={{ fontWeight: 800 }}>Prenota biglietti online</span>
        </span>
      </span>
      <FiArrowUpRight size={18} style={{ flexShrink: 0 }} />
    </motion.a>
  );
}

function MobileFloatingBookingButton() {
  return (
  <motion.a
  href={BOOKING_URL}
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Prenota biglietti online"
  className="d-lg-none"
  initial={{ opacity: 0, y: 20, scale: 0.9 }}
  animate={{ opacity: 1, y: 0, scale: 1 }}
  transition={{ duration: 0.3, ease: "easeOut", delay: 0.2 }}
  whileTap={{ scale: 0.94 }}
  style={{
  position: "fixed",
  right: 16,
  bottom: 24, // 👈 più in basso
  zIndex: 1088,

  width: 56,
  height: 56,
  borderRadius: "50%",

  display: "flex",
  alignItems: "center",
  justifyContent: "center",

  color: "#fff",
  textDecoration: "none",

  background: "rgba(255,255,255,0.10)",
  border: "1px solid rgba(255,255,255,0.18)",
  boxShadow: "0 14px 30px rgba(0,0,0,0.4)",
  backdropFilter: "blur(16px)",
  WebkitBackdropFilter: "blur(16px)",

  transition: "all 0.2s ease",
}}
>
  <FaTicketAlt size={22} />
</motion.a>
  );
}
