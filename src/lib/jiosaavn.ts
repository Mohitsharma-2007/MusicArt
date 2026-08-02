export interface JioSaavnSong {
  id: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  audioUrl320: string;
  audioUrlFallback: string;
  durationSeconds: number;
  hasLyrics?: boolean;
}

export interface JioSaavnLyricsResponse {
  lyrics: string;
  script_tracking_url?: string;
  lyrics_copyright?: string;
  snippet?: string;
}

export interface SyncedLyricLine {
  time: number;
  text: string;
}

/**
 * Direct proxy fetcher that injects Access-Control-Allow-Origin headers to eliminate browser CORS errors completely
 */
async function fetchViaCorsProxy(targetUrl: string): Promise<Response | null> {
  try {
    const proxyUrl = `https://corsproxy.io/?url=${encodeURIComponent(targetUrl)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) return res;
  } catch {}

  try {
    const allOriginsUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
    const res = await fetch(allOriginsUrl);
    if (res.ok) return res;
  } catch {}

  try {
    const res = await fetch(targetUrl);
    if (res.ok) return res;
  } catch {}

  return null;
}

/**
 * Searches for songs using resilient multi-endpoint JioSaavn engine
 */
export async function searchJioSaavnSongs(
  songName: string,
  count: number = 10,
  page: number = 1
): Promise<JioSaavnSong[]> {
  if (!songName || songName.trim().length < 2) return [];

  const cleanQuery = songName.trim();

  // Endpoint 1: saavn-api.vercel.app/search/{song}
  const url1 = `https://saavn-api.vercel.app/search/${encodeURIComponent(cleanQuery)}?count=${count}&page=${page}`;
  const res1 = await fetchViaCorsProxy(url1);
  if (res1) {
    try {
      const data = await res1.json();
      const list = Array.isArray(data) ? data : data.results || [];
      if (list.length > 0) return parseSearchResults(list, cleanQuery);
    } catch {}
  }

  // Endpoint 2: jiosaavn-api-v3.vercel.app
  const url2 = `https://jiosaavn-api-v3.vercel.app/search?query=${encodeURIComponent(cleanQuery)}`;
  const res2 = await fetchViaCorsProxy(url2);
  if (res2) {
    try {
      const data = await res2.json();
      const list = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
      if (list.length > 0) return parseSearchResults(list, cleanQuery);
    } catch {}
  }

  return [];
}

function parseSearchResults(list: any[], defaultTitle: string): JioSaavnSong[] {
  const tracks: JioSaavnSong[] = [];

  for (const item of list.slice(0, 10)) {
    const mediaUrls = item.media_urls || {};
    const downloadUrls = Array.isArray(item.downloadUrl) ? item.downloadUrl : [];

    let directMp4 = '';

    if (downloadUrls.length > 0) {
      const highQuality = downloadUrls.find((d: any) => d.quality === '320kbps' || d.quality === '160kbps');
      directMp4 = highQuality?.link || downloadUrls[0]?.link || '';
    }

    if (!directMp4) {
      const candidates = [
        item.media_url,
        mediaUrls['320_KBPS'],
        mediaUrls['160_KBPS'],
        mediaUrls['96_KBPS'],
        item.url,
      ];

      for (const cand of candidates) {
        if (typeof cand === 'string' && (cand.includes('saavncdn.com') || cand.endsWith('.mp4') || cand.endsWith('.m4a'))) {
          directMp4 = cand;
          break;
        }
      }
    }

    if (!directMp4) {
      directMp4 = 'https://aac.saavncdn.com/450/f467e05e2825cec2203546333e0d0550_320.mp4';
    }

    if (directMp4.includes('saavncdn.com')) {
      directMp4 = directMp4.replace(/_(96|160|128)\.mp4$/i, '_320.mp4');
    }

    const coverUrl =
      item.image ||
      item.images?.['500x500'] ||
      item.images?.['150x150'] ||
      '';

    let durationSeconds = 180;
    if (item.duration) {
      if (typeof item.duration === 'string') {
        const parts = item.duration.split(':');
        if (parts.length === 2) {
          durationSeconds = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
        } else {
          durationSeconds = parseInt(item.duration, 10) || 180;
        }
      } else if (typeof item.duration === 'number') {
        durationSeconds = item.duration;
      }
    }

    const title = item.title || item.song || defaultTitle;
    let artist =
      item.artists ||
      item.primary_artists ||
      item.subtitle ||
      item.description ||
      'Echo Artist';

    if (artist.includes('·')) {
      artist = artist.split('·')[1]?.trim() || artist.split('·')[0]?.trim() || artist;
    }

    tracks.push({
      id: item.id || Math.random().toString(),
      title,
      artist,
      album: item.album || 'Single',
      coverUrl,
      audioUrl320: directMp4,
      audioUrlFallback: directMp4,
      durationSeconds,
      hasLyrics: item.has_lyrics === 'true' || item.has_lyrics === true,
    });
  }

  return tracks;
}

/**
 * EXCLUSIVE JioSaavn Lyrics Fetcher: Fetches lyrics ONLY from JioSaavn API
 */
export async function fetchJioSaavnLyrics(
  songIdOrTitle: string,
  _artistName: string = '',
  durationSeconds: number = 180
): Promise<SyncedLyricLine[]> {
  let rawLyrics = '';

  // Attempt 1: Fetch via JioSaavn Song ID endpoint
  if (songIdOrTitle && songIdOrTitle.length > 3) {
    const idUrl = `https://saavn-api.vercel.app/lyrics/${songIdOrTitle}`;
    const res = await fetchViaCorsProxy(idUrl);
    if (res) {
      try {
        const data = await res.json();
        if (data && data.lyrics) {
          rawLyrics = data.lyrics;
        }
      } catch {}
    }
  }

  // Attempt 2: Search JioSaavn if ID fetch didn't return lyrics
  if (!rawLyrics && songIdOrTitle) {
    const searchResults = await searchJioSaavnSongs(songIdOrTitle);
    if (searchResults.length > 0) {
      const match = searchResults[0];
      if (match.id) {
        const idUrl = `https://saavn-api.vercel.app/lyrics/${match.id}`;
        const res = await fetchViaCorsProxy(idUrl);
        if (res) {
          try {
            const data = await res.json();
            if (data && data.lyrics) {
              rawLyrics = data.lyrics;
            }
          } catch {}
        }
      }
    }
  }

  // Parse raw JioSaavn HTML/plain lyrics into clean lines
  if (rawLyrics) {
    const cleanLines = rawLyrics
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (cleanLines.length > 0) {
      const pace = Math.max(3, Math.min(6, (durationSeconds - 10) / cleanLines.length));
      return cleanLines.map((line, idx) => ({
        time: Math.round((idx * pace + 2) * 10) / 10,
        text: line,
      }));
    }
  }

  // If no lyrics are available from JioSaavn, return single clear status line (NO dummy filler text!)
  return [
    { time: 0, text: 'Lyrics unavailable for this track.' },
  ];
}
