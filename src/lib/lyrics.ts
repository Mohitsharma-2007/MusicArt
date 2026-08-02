import { fetchJioSaavnLyrics } from './jiosaavn';

const LRCLIB_BASE = 'https://lrclib.net/api';
const REQUEST_TIMEOUT_MS = 8000;
const HIT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MISS_TTL_MS = 30 * 60 * 1000;

/** Sentinel line returned by the legacy JioSaavn fetcher when it finds nothing. */
const JIOSAAVN_EMPTY_SENTINEL = 'Lyrics unavailable for this track.';

/**
 * Filler artist names written by the submit form / imports. They are not real artists, so any
 * lookup keyed on them 404s and sabotages every artist-bearing rung. Treat them as "no artist".
 */
const PLACEHOLDER_ARTISTS = new Set([
  '',
  'echo artist',
  'unknown',
  'unknown artist',
  'various artists',
  'va',
]);

/** How far a candidate's duration may drift before we call it a different recording. */
const DURATION_TOLERANCE_SECONDS = 15;

export interface SyncedLyricLine {
  time: number;
  text: string;
}

export interface LyricsResult {
  lines: SyncedLyricLine[];
  synced: boolean;
  source: 'lrclib' | 'jiosaavn' | 'none';
  instrumental: boolean;
}

interface LrcLibTrack {
  id: number;
  trackName: string;
  artistName: string;
  albumName: string | null;
  duration: number;
  instrumental: boolean;
  plainLyrics: string | null;
  syncedLyrics: string | null;
}

interface CacheEntry {
  result: LyricsResult;
  expires: number;
}

const lyricsCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<LyricsResult>>();

const EMPTY_RESULT: LyricsResult = {
  lines: [],
  synced: false,
  source: 'none',
  instrumental: false,
};

/**
 * Parses an LRC document into time-sorted lyric lines.
 * Supports multiple time tags per line, enhanced word-level tags and `[offset:N]`.
 */
export function parseLRC(lrcText: string): SyncedLyricLine[] {
  if (!lrcText) return [];

  const offsetMatch = lrcText.match(/\[offset:\s*([+-]?\d+)\s*\]/i);
  const offsetSeconds = offsetMatch ? parseInt(offsetMatch[1], 10) / 1000 : 0;

  const out: SyncedLyricLine[] = [];

  for (const rawLine of lrcText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const timeTag = /\[(\d+):(\d+(?:[.:]\d+)?)\]/g;
    const times: number[] = [];
    let lastTagEnd = 0;
    let match: RegExpExecArray | null;

    while ((match = timeTag.exec(line)) !== null) {
      // Only leading time tags count; stop once lyric text has begun.
      if (match.index > lastTagEnd) break;
      const minutes = parseInt(match[1], 10);
      const seconds = parseFloat(match[2].replace(':', '.'));
      if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) continue;
      times.push(minutes * 60 + seconds);
      lastTagEnd = match.index + match[0].length;
    }

    // No numeric time tag => metadata line ([ti:], [ar:], [by:], ...) or junk. Drop it.
    if (times.length === 0) continue;

    const text = line
      .slice(lastTagEnd)
      .replace(/<\d+:\d+(?:[.:]\d+)?>/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Timestamped-but-empty lines are musical interludes.
    const finalText = text.length > 0 ? text : '♪';

    for (const time of times) {
      out.push({ time: Math.max(0, time - offsetSeconds), text: finalText });
    }
  }

  out.sort((a, b) => a.time - b.time);
  return out;
}

/**
 * Strips upload-site decoration from a track title (official video tags, remaster years, features).
 */
export function normalizeTitle(title: string): string {
  if (!title) return '';
  let out = title;

  out = out.replace(/\s*-\s*Topic\s*$/gi, '');
  out = out.replace(
    /\s*[([]\s*(?:official\s*)?(?:music\s*)?(?:lyric[s]?|video|audio|visuali[sz]er|version|mv|hd|hq|4k|8k|full\s*song|remaster(?:ed)?(?:\s*\d{4})?)[^)\]]*[)\]]/gi,
    ''
  );
  out = out.replace(/\s*[([][^)\]]*\b(?:official|explicit|clean|color\s*coded)\b[^)\]]*[)\]]/gi, '');
  out = out.replace(/\s*[([]\s*(?:feat\.?|ft\.?|featuring|with)\b[^)\]]*[)\]]/gi, '');
  out = out.replace(/\s*[([]\s*(?:remaster(?:ed)?|remastered\s*version)\b[^)\]]*[)\]]/gi, '');
  out = out.replace(/\s*[([]\s*\d{4}\s*remaster(?:ed)?\s*[)\]]/gi, '');
  out = out.replace(/\s*\|\s*.*$/g, '');
  out = out.replace(/\s+/g, ' ').trim();
  out = out.replace(/[-–—\s]+$/g, '').trim();

  return out.length > 0 ? out : title.trim();
}

/**
 * Collapses whitespace on an artist string without discarding collaborators.
 */
export function normalizeArtist(artist: string): string {
  if (!artist) return '';
  const out = artist
    .replace(/\s*-\s*Topic\s*$/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return out.length > 0 ? out : artist.trim();
}

/**
 * Returns just the lead artist from a collaboration string ("A, B & C" -> "A").
 */
export function primaryArtist(artist: string): string {
  const normalized = normalizeArtist(artist);
  if (!normalized) return '';
  const parts = normalized.split(/\s*(?:,|&|·|\/|\bx\b|\bfeat\.?\b|\bft\.?\b|\bfeaturing\b|\bwith\b)\s*/i);
  const first = parts[0]?.trim();
  return first && first.length > 0 ? first : normalized;
}

/**
 * True when an artist string carries no real information (empty or a known filler value).
 */
function isPlaceholderArtist(name: string | undefined | null): boolean {
  return PLACEHOLDER_ARTISTS.has(normalizeArtist(name ?? '').toLowerCase());
}

/** Loose two-way containment match, used to bias track-only results toward the right artist. */
function artistLooselyMatches(candidate: string, wanted: string): boolean {
  const a = candidate.trim().toLowerCase();
  const b = wanted.trim().toLowerCase();
  if (!a || !b) return false;
  return a.includes(b) || b.includes(a);
}

function buildSignal(external?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  if (!external) return timeout;
  if (typeof AbortSignal.any === 'function') {
    try {
      return AbortSignal.any([timeout, external]);
    } catch {
      return timeout;
    }
  }
  return timeout;
}

/**
 * Internal signal that a caller-supplied AbortSignal fired. Never escapes `fetchLyrics`.
 * Distinct from a real failure (404, network error, timeout), which still resolves to `null`.
 */
class LyricsAbortError extends Error {
  constructor() {
    super('Lyrics request aborted');
    this.name = 'AbortError';
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  // Bail before touching the network if the caller already gave up.
  if (signal?.aborted) throw new LyricsAbortError();
  try {
    const res = await fetch(url, { signal: buildSignal(signal) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    // A caller abort means "we don't know yet", so it must stay distinguishable from a
    // genuine miss. Anything else — HTTP failure, network error, our own request timeout —
    // is a real `null` answer, so we deliberately test the caller's signal, not err.name.
    if (signal?.aborted) throw new LyricsAbortError();
    return null;
  }
}

function buildQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  return search.toString();
}

/**
 * A record is only worth using if it actually carries lyric text. The `instrumental` flag alone
 * is not enough: LRCLIB holds instrumental-flagged entries with both lyric fields null, and
 * treating those as usable lets a lyric-less record beat a real one.
 */
function hasUsableLyrics(track: LrcLibTrack | null): boolean {
  if (!track) return false;
  return Boolean(track.syncedLyrics?.trim() || track.plainLyrics?.trim());
}

function pickBestResult(results: LrcLibTrack[], durationSeconds?: number): LrcLibTrack | null {
  if (!Array.isArray(results) || results.length === 0) return null;

  const usable = results.filter((r) => hasUsableLyrics(r));
  if (usable.length === 0) {
    // Nothing in this pool has lyrics. A genuinely instrumental record is still worth handing
    // back as the weakest possible candidate; `consider()` only surfaces it if no rung finds
    // real lyrics.
    return results.find((r) => r.instrumental) ?? null;
  }

  const withSynced = usable.filter((r) => Boolean(r.syncedLyrics?.trim()));
  const pool = withSynced.length > 0 ? withSynced : usable;

  if (typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)) {
    const delta = (candidate: LrcLibTrack): number =>
      Math.abs((candidate.duration ?? 0) - durationSeconds);

    // A duration miles off the requested one is a short edit or a cover, not this recording, so
    // it must never win on "closest" alone. Prefer the nearest candidate that is actually within
    // tolerance; if none is, ignore duration entirely and take the pool's first (best-ranked)
    // entry rather than the least-wrong wrong answer.
    const inTolerance = pool.filter((candidate) => delta(candidate) <= DURATION_TOLERANCE_SECONDS);
    if (inTolerance.length === 0) return pool[0];

    let best = inTolerance[0];
    for (const candidate of inTolerance.slice(1)) {
      if (delta(candidate) < delta(best)) best = candidate;
    }
    return best;
  }

  return pool[0];
}

function toResult(track: LrcLibTrack): LyricsResult | null {
  const syncedText = track.syncedLyrics?.trim();
  const plainText = track.plainLyrics?.trim();

  // Only honour the instrumental flag when the record genuinely carries no lyrics. LRCLIB has
  // mis-flagged uploads (e.g. credited to the composer) that still ship a full LRC document.
  if (track.instrumental && !syncedText && !plainText) {
    return {
      lines: [{ time: 0, text: '♪ Instrumental' }],
      synced: false,
      source: 'lrclib',
      instrumental: true,
    };
  }

  const synced = syncedText;
  if (synced) {
    const lines = parseLRC(synced);
    if (lines.length > 0) {
      return { lines, synced: true, source: 'lrclib', instrumental: false };
    }
  }

  const plain = plainText;
  if (plain) {
    const lines = plain
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
      .map((text) => ({ time: 0, text }));
    if (lines.length > 0) {
      return { lines, synced: false, source: 'lrclib', instrumental: false };
    }
  }

  return null;
}

async function lrcLibGet(
  artist: string,
  track: string,
  album?: string,
  durationSeconds?: number,
  signal?: AbortSignal
): Promise<LrcLibTrack | null> {
  const query = buildQuery({
    artist_name: artist,
    track_name: track,
    album_name: album,
    duration: typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)
      ? Math.round(durationSeconds)
      : undefined,
  });
  return await requestJson<LrcLibTrack>(`${LRCLIB_BASE}/get?${query}`, signal);
}

async function lrcLibSearch(
  params: Record<string, string | number | undefined>,
  signal?: AbortSignal
): Promise<LrcLibTrack[]> {
  const data = await requestJson<LrcLibTrack[]>(`${LRCLIB_BASE}/search?${buildQuery(params)}`, signal);
  return Array.isArray(data) ? data : [];
}

/** Candidate quality: real synced lyrics beat plain text, which beats an instrumental placeholder. */
function rankResult(result: LyricsResult): number {
  if (result.synced) return 3;
  if (!result.instrumental) return 2;
  return 1;
}

/**
 * Picks from a track-only search, biasing toward records credited to the artist we were given
 * before settling for the best-ranked result overall.
 */
function pickTrackOnly(
  results: LrcLibTrack[],
  wantedArtist: string,
  durationSeconds?: number
): LrcLibTrack | null {
  if (wantedArtist) {
    const matching = results.filter((r) => artistLooselyMatches(r.artistName ?? '', wantedArtist));
    const preferred = pickBestResult(matching, durationSeconds);
    if (preferred && hasUsableLyrics(preferred)) return preferred;
  }
  return pickBestResult(results, durationSeconds);
}

async function fetchFromLrcLib(
  artistName: string,
  trackName: string,
  opts: { album?: string; durationSeconds?: number; signal?: AbortSignal }
): Promise<LyricsResult | null> {
  const artist = normalizeArtist(artistName);
  const track = normalizeTitle(trackName);
  const lead = primaryArtist(artistName);
  const { album, durationSeconds, signal } = opts;

  if (!track) return null;

  // Weakest-acceptable answer seen so far (plain lyrics, or an instrumental placeholder). Never
  // terminal: an instrumental-flagged record with no lyrics must not stop the ladder, because a
  // later rung routinely finds a properly credited copy with full synced lyrics.
  let best: LyricsResult | null = null;

  const consider = (candidate: LrcLibTrack | null): LyricsResult | null => {
    if (!candidate) return null;
    const result = toResult(candidate);
    if (!result) return null;
    if (result.synced) return result; // Bail early: nothing outranks real synced lyrics.
    if (!best || rankResult(result) > rankResult(best)) best = result;
    return null;
  };

  // The submit form and legacy DB rows carry filler artist names ("Echo Artist"), which 404 on
  // every artist-keyed endpoint. Skip straight to the track-only rungs in that case.
  if (isPlaceholderArtist(artist)) {
    let hit = consider(pickBestResult(await lrcLibSearch({ q: track }, signal), durationSeconds));
    if (hit) return hit;

    hit = consider(pickBestResult(await lrcLibSearch({ track_name: track }, signal), durationSeconds));
    if (hit) return hit;

    return best;
  }

  // 1. Exact lookup with everything we know.
  let hit = consider(await lrcLibGet(artist, track, album, durationSeconds, signal));
  if (hit) return hit;

  // 2. Exact lookup without duration (LRCLIB 404s on a +/-2s mismatch).
  if (durationSeconds !== undefined || album) {
    hit = consider(await lrcLibGet(artist, track, undefined, undefined, signal));
    if (hit) return hit;
  }

  // 3. Structured search with the cleaned values.
  hit = consider(
    pickBestResult(await lrcLibSearch({ track_name: track, artist_name: artist }, signal), durationSeconds)
  );
  if (hit) return hit;

  // 4. Structured search with the lead artist only.
  if (lead && lead.toLowerCase() !== artist.toLowerCase()) {
    hit = consider(
      pickBestResult(await lrcLibSearch({ track_name: track, artist_name: lead }, signal), durationSeconds)
    );
    if (hit) return hit;
  }

  // 5. Free-text search combining track and artist.
  const freeText = `${track} ${lead || artist}`.trim();
  if (freeText) {
    hit = consider(pickBestResult(await lrcLibSearch({ q: freeText }, signal), durationSeconds));
    if (hit) return hit;
  }

  // 6. Last resort: the track name alone. Supplied artist strings are often wrong, incomplete or
  // credited to the composer, so the title is the more reliable key — we just re-bias the pool
  // toward the requested artist before accepting the best synced result.
  hit = consider(pickTrackOnly(await lrcLibSearch({ q: track }, signal), lead || artist, durationSeconds));
  if (hit) return hit;

  return best;
}

async function fetchFromJioSaavn(
  artistName: string,
  trackName: string,
  signal?: AbortSignal
): Promise<LyricsResult> {
  if (signal?.aborted) throw new LyricsAbortError();
  try {
    const lines = await fetchJioSaavnLyrics(trackName, artistName);
    if (!Array.isArray(lines) || lines.length === 0) return EMPTY_RESULT;

    const isSentinel = lines.length === 1 && lines[0]?.text?.trim() === JIOSAAVN_EMPTY_SENTINEL;
    if (isSentinel) return EMPTY_RESULT;

    // JioSaavn only ever yields plain text, so timings are never trustworthy.
    return {
      lines: lines.map((l) => ({ time: 0, text: l.text })),
      synced: false,
      source: 'jiosaavn',
      instrumental: false,
    };
  } catch {
    if (signal?.aborted) throw new LyricsAbortError();
    return EMPTY_RESULT;
  }
}

function cacheKey(artistName: string, trackName: string, durationSeconds?: number): string {
  const duration =
    typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)
      ? String(Math.round(durationSeconds))
      : '';
  return `${normalizeArtist(artistName).toLowerCase()}|${normalizeTitle(trackName).toLowerCase()}|${duration}`;
}

/**
 * Fetches real time-synced lyrics from LRCLIB, falling back to JioSaavn plain text.
 * Never throws and never fabricates timestamps: `synced` is true only for genuine LRC data.
 */
export async function fetchLyrics(
  artistName: string,
  trackName: string,
  opts?: { album?: string; durationSeconds?: number; signal?: AbortSignal }
): Promise<LyricsResult> {
  if (!trackName || !trackName.trim()) return EMPTY_RESULT;

  const key = cacheKey(artistName, trackName, opts?.durationSeconds);

  const cached = lyricsCache.get(key);
  if (cached) {
    if (cached.expires > Date.now()) return cached.result;
    lyricsCache.delete(key);
  }

  // Only signal-less requests may join or populate `inFlight`. A shared task holds just the
  // first caller's signal, so if that caller aborted, a joining caller would inherit an empty
  // result it never asked to abort. Signal-bearing calls therefore always run standalone.
  const shareable = !opts?.signal;
  if (shareable) {
    const pending = inFlight.get(key);
    if (pending) return await pending;
  }

  const task = (async (): Promise<LyricsResult> => {
    let result: LyricsResult = EMPTY_RESULT;
    try {
      const lrclib = await fetchFromLrcLib(artistName, trackName, {
        album: opts?.album,
        durationSeconds: opts?.durationSeconds,
        signal: opts?.signal,
      });
      result = lrclib ?? (await fetchFromJioSaavn(artistName, trackName, opts?.signal));
    } catch (err) {
      // An abort is not an answer: resolve empty (we never throw) but leave the cache
      // untouched so the next attempt for this track re-queries instead of seeing a
      // 30-minute poisoned miss.
      if (isAbortError(err)) return EMPTY_RESULT;
      result = EMPTY_RESULT;
    }

    const ttl = result.lines.length > 0 ? HIT_TTL_MS : MISS_TTL_MS;
    lyricsCache.set(key, { result, expires: Date.now() + ttl });
    return result;
  })();

  if (!shareable) return await task;

  inFlight.set(key, task);
  try {
    return await task;
  } finally {
    inFlight.delete(key);
  }
}

/**
 * Backwards-compatible wrapper that returns only the lyric lines.
 */
export async function fetchRealSyncedLyrics(
  artistName: string,
  trackName: string,
  durationSeconds?: number
): Promise<SyncedLyricLine[]> {
  const result = await fetchLyrics(artistName, trackName, { durationSeconds });
  return result.lines;
}
