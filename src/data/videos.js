const pub = p => "/" + p.replace(/^\/+/, "");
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

  const res = await fetchWithDeadline(url.toString());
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

    const res = await fetchWithDeadline(url.toString());
    if (!res.ok) throw new Error("Impossibile leggere i video del canale");
    const data = await res.json();

    const items = (data.items || [])
      .filter((item) => item?.snippet?.resourceId?.videoId && !["Private video", "Deleted video"].includes(item.snippet.title))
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
          publishedAt: item?.contentDetails?.videoPublishedAt || item?.snippet?.publishedAt || null,
        };
      });

    all = [...all, ...items];
    pageToken = data.nextPageToken || "";
  } while (pageToken);

  return [...new Map(all.map(item=>[item.id,item])).values()];
}


export { getUploadsPlaylistId, getAllPlaylistVideos, CHANNEL_URL };

async function fetchWithDeadline(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try { return await fetch(url, { signal: controller.signal }); }
  finally { clearTimeout(timeout); }
}
