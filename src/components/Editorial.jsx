import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiArrowRight, FiArrowUpRight, FiArrowLeft, FiX, FiPlus } from 'react-icons/fi';
import { format, normalize } from '../lib/programma';

const cms = window.SiparioCMS;
const Desk = createContext(null);
export const useDesk = () => useContext(Desk);
export const articleUrl = (entry) => cms.entryUrl(entry);
const destinations = {
  news: ['Notizie', '/notizie'],
  press: ['Rassegna stampa', '/rassegna-stampa'],
  video: ['Video', '/video'],
  production: ['Archivio spettacoli', '/archivio'],
  album: ['Galleria', '/galleria'],
  section: ['Home', '/'],
};

export function DeskProvider({ children }) {
  const [data, setData] = useState(() => ({ ...cms.seed(), loading: true }));
  useEffect(() => {
    let active = true;
    async function read() {
      const next = await cms.readPublic();
      if (active) setData(next);
    }
    read();
    function sync(event) {
      if (event.key === 'sipario-redazione-v3:public' && cms.localPreview) read();
    }
    window.addEventListener('storage', sync);
    return () => {
      active = false;
      window.removeEventListener('storage', sync);
    };
  }, []);
  const list = (kind) => data.items.filter((item) => item.kind === kind);
  return <Desk.Provider value={{ ...data, list }}>{children}</Desk.Provider>;
}
function useImage(ref) {
  const [url, set] = useState('');
  useEffect(() => {
    let current = true;
    set('');
    if (ref)
      cms.publicImage(ref).then((src) => {
        if (current) set(src);
      });
    return () => {
      current = false;
    };
  }, [ref]);
  return url;
}
export function DeskImage({ source, alt = '', ...props }) {
  const url = useImage(source);
  return url ? <img {...props} src={url} alt={alt} /> : null;
}
export function Cover() {
  const { pathname } = useLocation();
  const cover = useDesk().pageCovers?.[pathname.slice(1)];
  const desktop = useImage(cover?.image),
    mobile = useImage(cover?.mobileImage);
  const position = (focus = [50, 45]) => focus.join('% ') + '%';
  if (!desktop) return null;
  return (
    <figure
      className="page-cover"
      style={{
        '--desktop': position(cover.desktopFocus || undefined),
        '--mobile': position(cover.mobileFocus || undefined),
      }}
    >
      <picture>
        {mobile && <source media="(max-width:760px)" srcSet={mobile} />}
        <img src={desktop} alt={cover.alt} />
      </picture>
      {cover.credit && <figcaption>{cover.credit}</figcaption>}
    </figure>
  );
}
export function Body({ text, inline = false }) {
  const target = useRef(null);
  useEffect(() => {
    if (text) target.current.replaceChildren(inline ? cms.formattedInline(text) : cms.formattedBody(text));
  }, [text, inline]);
  return text ? <div className={inline ? 'summary' : 'article-text'} ref={target} /> : null;
}
function Video({ file }) {
  const [src, set] = useState('');
  useEffect(() => {
    let dispose,
      active = true;
    cms.videoSource(file).then((play) => {
      if (!active) play?.dispose();
      else {
        dispose = play?.dispose;
        set(play?.src || '');
      }
    });
    return () => {
      active = false;
      dispose?.();
    };
  }, [file]);
  return src ? (
    <video
      className="desk-film"
      src={src}
      controls
      playsInline
      preload="metadata"
      onPlay={() => window.dispatchEvent(new Event('sipario:video'))}
    />
  ) : null;
}
function Meta({ item }) {
  return (
    <p className="story-meta">
      {[item.date && format(Date.parse(item.date + 'T12:00:00Z')), item.source, item.author]
        .filter(Boolean)
        .join(' · ')}
    </p>
  );
}
function StoryLink({ item }) {
  const source = item.image || item.photos?.[0]?.image;
  return (
    <Link className="story" to={articleUrl(item)}>
      {source && <DeskImage source={source} alt={item.alt} loading="lazy" />}
      <Meta item={item} />
      <h3>{item.title}</h3>
      <Body text={item.summary} inline />
      <span className="story-more">
        {item.kind === 'album' ? 'Apri album' : item.kind === 'video' ? 'Guarda il video' : 'Leggi di più'}{' '}
        <FiArrowUpRight />
      </span>
    </Link>
  );
}
function Featured({ item }) {
  const dialog = useRef(null);
  useEffect(() => {
    const key = 'sipario:news:' + item.id;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {}
    const timer = setTimeout(() => {
      dialog.current?.showModal();
      try {
        sessionStorage.setItem(key, '1');
      } catch {}
    }, 1500);
    return () => clearTimeout(timer);
  }, [item.id]);
  return (
    <dialog ref={dialog} className="featured-news" aria-labelledby="featured-title">
      <button aria-label="Chiudi" onClick={() => dialog.current.close()}>
        <FiX />
      </button>
      <p className="eyebrow">In evidenza</p>
      <h2 id="featured-title">{item.title}</h2>
      <Body text={item.summary} inline />
      <Link className="action" to={articleUrl(item)}>
        Leggi la notizia <FiArrowRight />
      </Link>
    </dialog>
  );
}
function sorted(items) {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}
export function NewsHome() {
  const { list, featured, featuredUntil } = useDesk();
  const news = sorted(list('news')).slice(0, 3);
  const sections = list('section').filter((s) => s.home);
  const feature = list('news').find(
    (n) => n.id === featured && (!featuredUntil || Date.parse(featuredUntil) > Date.now()),
  );
  return (
    <>
      {feature && <Featured item={feature} />}
      {!!news.length && (
        <section className="wrap section news-home">
          <div className="section-heading">
            <h2>Ultime notizie</h2>
            <Link className="text-link" to="/notizie">
              Tutte le notizie <FiArrowRight />
            </Link>
          </div>
          <div className="stories">
            {news.map((item) => (
              <StoryLink key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
      {!!sections.length && (
        <div className="wrap stories extras">
          {sections.map((item) => (
            <StoryLink key={item.id} item={item} />
          ))}
        </div>
      )}
    </>
  );
}
export function Stories({ kind, embedded = false, query = '' }) {
  const { list, loading, unavailable } = useDesk();
  const stories = sorted(list(kind)).filter((i) =>
    normalize([i.title, i.body, i.author, i.cast].join(' ')).includes(normalize(query)),
  );
  const content = (
    <div className="stories">
      {stories.map((item) => (
        <StoryLink item={item} key={item.id} />
      ))}
    </div>
  );
  if (embedded)
    return stories.length ? (
      <section className="embedded">
        <h2>{kind === 'production' ? 'Dalla compagnia' : 'Dalla redazione'}</h2>
        {content}
      </section>
    ) : null;
  return (
    <section className="wrap section">
      <p className="eyebrow">Sipario Aperto</p>
      <h1>{destinations[kind][0]}</h1>
      {stories.length ? (
        content
      ) : (
        <p className="intro" role="status">
          {loading
            ? 'Caricamento…'
            : unavailable
              ? 'Contenuti momentaneamente non disponibili.'
              : kind === 'press'
                ? 'Non ci sono ancora articoli in rassegna stampa.'
                : 'Non ci sono ancora notizie pubblicate.'}
        </p>
      )}
    </section>
  );
}
function Photos({ items }) {
  const dialog = useRef(null);
  const [index, set] = useState(0);
  if (!items?.length) return null;
  const item = items[index] || items[0];
  const move = (step) => set((i) => (i + step + items.length) % items.length);
  return (
    <div className="gallery">
      {items.map((entry, i) => (
        <button
          key={entry.id}
          onClick={() => {
            set(i);
            dialog.current.showModal();
          }}
          aria-label={'Ingrandisci ' + (entry.title || entry.alt || 'foto ' + (i + 1))}
        >
          <DeskImage loading="lazy" source={entry.image} alt={entry.alt} />
          {entry.title || entry.alt}
          {entry.source && <small> · {entry.source}</small>}
        </button>
      ))}
      <dialog
        ref={dialog}
        aria-label="Galleria"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
      >
        <DeskImage source={item.image} alt={item.alt} />
        <div className="actions">
          {items.length > 1 && (
            <button aria-label="Precedente" onClick={() => move(-1)}>
              <FiArrowLeft />
            </button>
          )}
          <span>
            {index + 1} / {items.length}
          </span>
          {items.length > 1 && (
            <button aria-label="Successiva" onClick={() => move(1)}>
              <FiArrowRight />
            </button>
          )}
          <button aria-label="Chiudi" onClick={() => dialog.current.close()}>
            <FiX />
          </button>
        </div>
      </dialog>
    </div>
  );
}
export function Gallery() {
  const { list } = useDesk();
  return (
    <section className="wrap section">
      <p className="eyebrow">Sipario Aperto</p>
      <h1>Galleria</h1>
      {!!list('album').length && (
        <div className="stories">
          {list('album').map((item) => (
            <StoryLink item={item} key={item.id} />
          ))}
        </div>
      )}
      <Photos items={list('photo')} />
    </section>
  );
}
function Contents({ item }) {
  return (
    <>
      <Meta item={item} />
      <Body text={item.summary} inline />
      {item.image && <DeskImage className="article-image" source={item.image} alt={item.alt} />}
      {item.video && <Video file={item.video.file} />}
      <Body text={item.body} />
      {item.cast && (
        <>
          <h2>In scena</h2>
          <Body text={item.cast} />
        </>
      )}
      {item.credits && (
        <>
          <h2>Crediti</h2>
          <Body text={item.credits} />
        </>
      )}
      {item.link && (
        <a href={item.link} className="text-link">
          {item.label || 'Apri la fonte'} <FiArrowUpRight />
        </a>
      )}
      <Photos items={item.photos} />
    </>
  );
}
export function Guides() {
  const { list } = useDesk();
  return (
    <>
      {list('guide').map((item) => (
        <details key={item.id}>
          <summary>
            {item.title}
            <FiPlus />
          </summary>
          <Contents item={item} />
        </details>
      ))}
      {!!list('tour').length && (
        <Link className="text-link" to="/dietro-il-sipario">
          Dietro il sipario <FiArrowRight />
        </Link>
      )}
    </>
  );
}
export function Tour() {
  const { list } = useDesk();
  return (
    <div className="wrap section article">
      <h1>Dietro il sipario</h1>
      {list('tour').map((item) => (
        <section id={item.zone} key={item.id}>
          <h2>{item.title}</h2>
          <Contents item={item} />
        </section>
      ))}
    </div>
  );
}
export function Article() {
  const { items, loading, unavailable } = useDesk();
  const location = useLocation();
  const item = cms.routedEntry(items, location);
  useEffect(() => {
    if (!item) return;
    document.title = item.title + ' | Sipario Aperto';
    document.querySelector('meta[property="og:title"]').content = document.title;
    document.querySelector('meta[name=description]').content = (
      item.summary ||
      item.body ||
      item.title
    ).slice(0, 155);
  }, [item, location.pathname]);
  if (!item)
    return (
      <div className="wrap section">
        <p role="status">
          {loading
            ? 'Caricamento…'
            : unavailable
              ? 'Contenuto momentaneamente non disponibile.'
              : 'Contenuto non disponibile.'}
        </p>
        <Link className="text-link" to="/">
          Torna alla home
        </Link>
      </div>
    );
  const [label, url] = destinations[item.kind];
  return (
    <article className="wrap section article">
      <Link to={url} className="text-link">
        <FiArrowLeft />
        {label}
      </Link>
      <h1>{item.title}</h1>
      <Contents item={item} />
    </article>
  );
}
