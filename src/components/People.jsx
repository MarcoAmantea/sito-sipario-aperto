import { useLayoutEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiArrowRight, FiChevronRight, FiX } from 'react-icons/fi';
import { Body, DeskImage, useDesk } from './Editorial';
import './people.css';

function Portrait({ person, large = false }) {
  const initials = person.title
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
  return (
    <div className="person-portrait">
      <span aria-hidden="true">{initials}</span>
      {person.image && (
        <DeskImage
          key={person.image}
          source={person.image}
          loading={large ? 'eager' : 'lazy'}
          alt={large ? person.alt || person.title : ''}
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
    </div>
  );
}

function tilt(event) {
  if (event.pointerType !== 'mouse') return;
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  card.style.setProperty('--tilt-x', (0.5 - y) * 10 + 'deg');
  card.style.setProperty('--tilt-y', (x - 0.5) * 10 + 'deg');
  card.style.setProperty('--light', x * 100 + '%');
}

function Profile({ people, index, select, close }) {
  const dialog = useRef(null);
  const person = people[index];
  const multiple = people.length > 1;
  function step(direction) {
    select(people[(index + direction + people.length) % people.length].id);
  }
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="person-dialog"
      aria-labelledby="profile-name"
      aria-describedby="profile-role"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        if (!multiple || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
      }}
    >
      <div className="profile-frame">
        <button type="button" className="profile-close" aria-label="Chiudi scheda" onClick={close}>
          <FiX />
        </button>
        <div className="profile-scroll" key={person.id} tabIndex={0} role="region" aria-label="Biografia">
          <Portrait person={person} large />
          <div className="profile-copy">
            <h2 id="profile-name">{person.title}</h2>
            <p id="profile-role">{person.role}</p>
            <Body text={person.body} />
          </div>
        </div>
        {multiple && (
          <div className="profile-nav">
            <button type="button" aria-label="Scheda precedente" onClick={() => step(-1)}>
              <FiArrowLeft />
            </button>
            <span aria-live="polite" aria-atomic="true">
              <span className="visually-hidden">{person.title}, </span>
              {String(index + 1).padStart(2, '0')} <span>/</span> {String(people.length).padStart(2, '0')}
            </span>
            <button type="button" aria-label="Scheda successiva" onClick={() => step(1)}>
              <FiArrowRight />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

export function People() {
  const { list, loading } = useDesk();
  const people = loading ? [] : list('staff');
  const reduced = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const selected = params.get('profilo');
  const index = people.findIndex((person) => person.id === selected);

  function select(id) {
    const next = new URLSearchParams(params);
    next.set('profilo', id);
    setParams(next, { replace: index >= 0, state: index >= 0 ? state : { fromGrid: true } });
  }
  function close() {
    if (state?.fromGrid) return navigate(-1);
    const next = new URLSearchParams(params);
    next.delete('profilo');
    setParams(next, { replace: true });
  }
  return (
    <>
      {loading && (
        <p className="people-loading" role="status">
          Caricamento dei profili…
        </p>
      )}
      <div className="people-grid" aria-busy={!!loading}>
        {people.map((person, position) => (
          <motion.article
            className="person-card"
            key={person.id}
            initial={reduced ? false : { opacity: 0.65, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.55, delay: Math.min(position, 5) * 0.032, ease: [0.16, 1, 0.3, 1] }}
            onPointerMove={reduced ? undefined : tilt}
          >
            <div className="person-badge">
              <Portrait person={person} />
              <div className="person-caption">
                <h2>{person.title}</h2>
                <p>{person.role}</p>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={'Apri scheda di ' + person.title}
                  onClick={() => select(person.id)}
                >
                  Apri scheda <FiChevronRight />
                </button>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
      {index >= 0 && <Profile people={people} index={index} select={select} close={close} />}
    </>
  );
}
