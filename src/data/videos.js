const pub = p => "/" + p.replace(/^\/+/, "");
const CHANNEL_URL = "https://www.youtube.com/@sipario_aperto";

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

export { CHANNEL_URL };

const catalog = "https://europe-west1-sipario-aperto-online.cloudfunctions.net/youtubeCatalog";

export async function getChannelVideos() {
  const res = await fetchWithDeadline(catalog);
  if (!res.ok) throw new Error("Catalogo YouTube non disponibile");
  const { videos } = await res.json();
  if (!Array.isArray(videos)) throw new Error("Catalogo YouTube non valido");
  return videos.map(({ id, title, description, thumbnail, publishedAt }) => ({
    id, title, description, publishedAt,
    cover: getCover(title, thumbnail),
    tags: getTags(title, description),
  }));
}


async function fetchWithDeadline(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try { return await fetch(url, { signal: controller.signal }); }
  finally { clearTimeout(timeout); }
}
