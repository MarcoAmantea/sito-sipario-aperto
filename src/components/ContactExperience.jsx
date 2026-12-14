import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { FaWhatsapp } from 'react-icons/fa';
import { FiArrowUpRight, FiPhone, FiMail, FiSend, FiCheck, FiLoader } from 'react-icons/fi';
import { sendContact } from '../lib/contact';

import '../contact-experience.css';

const people = [
  {
    name: 'Carmine De Pascale',
    role: 'Direzione artistica',
    about: 'Il palcoscenico, i progetti, le nuove idee.',
    phone: '3383009575',
    image: '/direttore.jpg',
  },
  {
    name: 'Valeria De Pascale',
    role: 'Organizzazione',
    about: 'Informazioni e una mano per orientarti.',
    phone: '3496918030',
    image: '/people/valeria.png',
  },
  {
    name: 'Marco Amantea',
    role: 'Web & Digital',
    about: 'Il sito e il mondo digitale del teatro.',
    phone: '3407066819',
    image: '/people/marco.jpg',
  },
];
const topics = ['Informazioni generali', 'Informazioni spettacolo', 'Laboratori', 'Collaborazioni'];
function Reveal({ children, className }) {
  return <div className={className}>{children}</div>;
}
function Person({ person, index }) {
  const [failed, setFailed] = useState(false);
  return (
    <Reveal className="cx-person">
      <div className="cx-person-top">
        <div className="cx-portrait">
          {failed ? (
            <span aria-label={person.name}>
              {person.name
                .split(' ')
                .map((s) => s[0])
                .join('')}
            </span>
          ) : (
            <img src={person.image} alt={person.name} loading="lazy" onError={() => setFailed(true)} />
          )}
          <FaWhatsapp className="cx-profile-badge" aria-hidden="true" />
        </div>
        <span className="cx-person-index">0{index + 1}</span>
      </div>
      <p className="cx-role">{person.role}</p>
      <h3>{person.name}</h3>
      <p className="cx-person-about">{person.about}</p>
      <a
        className="cx-whatsapp"
        href={`https://wa.me/39${person.phone}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Scrivi a ${person.name} su WhatsApp (nuova scheda)`}
      >
        <FaWhatsapp aria-hidden="true" />
        <span>Scrivi su WhatsApp</span>
        <FiArrowUpRight aria-hidden="true" />
      </a>
      <a
        className="cx-phone"
        href={`tel:+39${person.phone}`}
        aria-label={`Chiama ${person.name} al +39 ${person.phone}`}
      >
        <FiPhone aria-hidden="true" />
        +39 {person.phone.slice(0, 3)} {person.phone.slice(3, 6)} {person.phone.slice(6)}
      </a>
    </Reveal>
  );
}

export default function ContactExperience() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const lock = useRef(false);
  const formRef = useRef(null);
  const [subject, setSubject] = useState(
    params.has('laboratorio')
      ? 'Laboratori'
      : params.has('interesse')
        ? 'Informazioni spettacolo'
        : topics[0],
  );
  const [values, setValues] = useState({
    name: '',
    email: '',
    message: params.has('laboratorio')
      ? 'Vorrei informazioni sul laboratorio annuale ' + params.get('laboratorio') + '. '
      : params.has('interesse')
        ? `Vorrei informazioni su “${params.get('interesse')}”. `
        : '',
    privacy: false,
  });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState('');
  function update(e) {
    const { name, value, type, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === 'checkbox' ? checked : value }));
    setErrors((v) => ({ ...v, [name]: '' }));
  }
  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    const next = {};
    if (!values.name.trim()) next.name = 'Inserisci il tuo nome.';
    if (!values.email.trim() || !formRef.current.elements.email.validity.valid)
      next.email = 'Inserisci un indirizzo email valido, ad esempio nome@email.it.';
    if (values.message.trim().length < 10)
      next.message = 'Scrivi almeno 10 caratteri per raccontarci la tua richiesta.';
    if (!values.privacy) next.privacy = 'Conferma di aver letto l’informativa per inviare il messaggio.';
    setErrors(next);
    if (Object.keys(next).length) {
      formRef.current.elements[Object.keys(next)[0]].focus();
      return;
    }
    lock.current = true;
    setSending(true);
    setFailure('');
    try {
      const data = new FormData(formRef.current);
      data.set('name', values.name.trim());
      data.set('email', values.email.trim());
      data.set('message', values.message.trim());
      data.append('_subject', 'Nuovo messaggio dal sito Sipario Aperto');
      await sendContact(data);
      navigate('/grazie', { state: { sent: true } });
    } catch {
      setFailure(
        'Il messaggio non è partito. I tuoi dati sono ancora qui: riprova oppure contattaci su WhatsApp.',
      );
    } finally {
      lock.current = false;
      setSending(false);
    }
  }
  const fieldProps = (name) => ({
    name,
    id: `cx-${name}`,
    value: values[name],
    onChange: update,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `cx-${name}-error` : undefined,
  });
  return (
    <div className="cx-page">
      <header className="wrap cx-hero">
        <p className="eyebrow">Teatro La Locandina · Pagani</p>
        <h1>Contatti</h1>
      </header>

      <section className="wrap cx-team" id="referenti" aria-labelledby="cx-team-title">
        <div className="cx-section-head">
          <div>
            <p className="eyebrow">
              <span />
              Telefono e WhatsApp
            </p>
            <h2 id="cx-team-title">
              I <em>referenti</em>
            </h2>
          </div>
          <p>
            <FaWhatsapp />
            Scrivici su WhatsApp
            <br />
            oppure chiamaci direttamente.
          </p>
        </div>
        <div className="cx-people">
          {people.map((person, index) => (
            <Person key={person.phone} person={person} index={index} />
          ))}
        </div>
      </section>
      <section id="scrivi" className="wrap cx-write" aria-labelledby="cx-form-title">
        <Reveal className="cx-write-intro">
          <p className="eyebrow">
            <span />
            Preferisci scriverci qui?
          </p>
          <h2>
            Scrivi alla <em>compagnia</em>
          </h2>
          <p>Per informazioni, proposte e collaborazioni puoi anche inviarci un’email.</p>
          <div className="cx-form-guide">
            <span>
              <FiCheck />
              Scegli l’argomento
            </span>
            <span>
              <FiCheck />
              Lascia i tuoi recapiti
            </span>
            <span>
              <FiCheck />
              Raccontaci la tua richiesta
            </span>
          </div>
          <a href="mailto:siparioapertoteatro@gmail.com" className="cx-email">
            <FiMail />
            <span>siparioapertoteatro@gmail.com</span>
            <FiArrowUpRight />
          </a>
        </Reveal>
        <Reveal className="cx-form-shell">
          <form ref={formRef} onSubmit={submit} noValidate aria-busy={sending}>
            <div className="cx-form-heading">
              <h3 id="cx-form-title">Il tuo messaggio</h3>
              <FiMail aria-hidden="true" />
            </div>
            <p className="cx-required">Tutti i campi sono obbligatori.</p>
            <fieldset disabled={sending}>
              <legend>
                01 <span>Di cosa parliamo?</span>
              </legend>
              <div className="cx-topics">
                {topics.map((topic) => (
                  <label key={topic} className={subject === topic ? 'is-selected' : ''}>
                    <input
                      type="radio"
                      name="subject"
                      value={topic}
                      checked={subject === topic}
                      onChange={() => setSubject(topic)}
                    />
                    <span>{topic}</span>
                    {subject === topic && <FiCheck aria-hidden="true" />}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset disabled={sending}>
              <legend>
                02 <span>Come possiamo risponderti?</span>
              </legend>
              <div className="cx-fields">
                <div>
                  <label htmlFor="cx-name">Nome e cognome</label>
                  <input
                    {...fieldProps('name')}
                    autoComplete="name"
                    placeholder="Come ti chiami?"
                    required
                    maxLength={120}
                  />
                  {errors.name && (
                    <p className="cx-error" id="cx-name-error">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="cx-email">Email</label>
                  <input
                    {...fieldProps('email')}
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="nome@email.it"
                    required
                    maxLength={200}
                  />
                  {errors.email && (
                    <p className="cx-error" id="cx-email-error">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>
            </fieldset>
            <fieldset disabled={sending}>
              <legend>
                03 <span>Ti ascoltiamo.</span>
              </legend>
              <label htmlFor="cx-message">Il tuo messaggio</label>
              <textarea
                {...fieldProps('message')}
                rows={5}
                required
                minLength={10}
                maxLength={5000}
                placeholder="Vorrei sapere di più su…"
              />
              <div className="cx-message-meta">
                <span>
                  {errors.message ? (
                    <span className="cx-error" id="cx-message-error">
                      {errors.message}
                    </span>
                  ) : (
                    'Almeno 10 caratteri. Prenditi lo spazio che ti serve.'
                  )}
                </span>
                <span>{values.message.length}/5000</span>
              </div>
              <label className="cx-consent">
                <input
                  id="cx-privacy"
                  name="privacy"
                  type="checkbox"
                  required
                  checked={values.privacy}
                  onChange={update}
                  aria-invalid={!!errors.privacy}
                  aria-describedby={errors.privacy ? 'cx-privacy-error' : undefined}
                />
                <span>
                  Ho letto l’
                  <Link to="/privacy" target="_blank" rel="noreferrer">
                    informativa privacy (nuova scheda)
                  </Link>{' '}
                  e acconsento al trattamento dei dati per questa richiesta.
                </span>
              </label>
              {errors.privacy && (
                <p className="cx-error" id="cx-privacy-error">
                  {errors.privacy}
                </p>
              )}
            </fieldset>
            {failure && (
              <div className="cx-failure" role="alert">
                {failure}
              </div>
            )}
            <button className="cx-submit" type="submit" disabled={sending}>
              {sending ? (
                <>
                  <FiLoader className="cx-spinner" />
                  Invio in corso…
                </>
              ) : (
                <>
                  Invia il messaggio <FiSend />
                </>
              )}
            </button>
            <p className="cx-form-foot" role="status">
              {sending
                ? 'Stiamo inviando la tua richiesta.'
                : 'Ti risponderemo all’indirizzo email indicato.'}
            </p>
          </form>
        </Reveal>
      </section>
      <section className="wrap section">
        <Link className="text-link" to="/teatro">
          Come raggiungere il teatro <FiArrowUpRight />
        </Link>
      </section>
    </div>
  );
}
