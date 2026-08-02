import { useState, useEffect } from 'react';
import { Play, Sparkles, Music2, RefreshCw, Music } from 'lucide-react';
import { supabase, type SongRecord } from '../lib/supabase';

interface MusicLibraryProps {
  onSelectSong: (song: SongRecord) => void;
  addedSongs: SongRecord[];
}

/*
 * A marquee copy narrower than the viewport leaves a visible gap at the wrap
 * point, so a 1-3 song library would look broken. Instead of falling back to a
 * static row, the list is repeated until one copy holds at least this many
 * cards (~2700px at the sm card width), which covers wide desktop viewports.
 */
const RAIL_MIN_CARDS = 8;

/* Seconds of travel contributed by each card on the rail. Multiplying by the
 * final rendered card count (not the raw song count) keeps the pixels-per-second
 * rate roughly constant, so a 3-song and a 30-song library drift at a similar
 * speed rather than one blurring past. */
const SECONDS_PER_CARD = 6;

const formatDuration = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

/* Real per-song info in place of the old vendor badge. */
const getSongTag = (song: SongRecord): string => {
  if (song.genre) return song.genre;
  if (song.duration_seconds) return formatDuration(song.duration_seconds);
  return 'Archive';
};

export const MusicLibrary = ({ onSelectSong, addedSongs }: MusicLibraryProps) => {
  const [songs, setSongs] = useState<SongRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchSongs = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('songs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching songs from Supabase:', error);
      }

      const dbSongs = data || [];
      const merged = [...addedSongs, ...dbSongs];

      // Deduplicate songs by title
      const unique = Array.from(new Set(merged.map((s) => s.title.toLowerCase()))).map(
        (lowerTitle) => merged.find((s) => s.title.toLowerCase() === lowerTitle)!
      );

      setSongs(unique);
    } catch {
      setSongs(addedSongs);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSongs();
  }, [addedSongs]);

  // One marquee copy: the library repeated enough times to span the rail.
  const repeats = songs.length > 0 ? Math.max(1, Math.ceil(RAIL_MIN_CARDS / songs.length)) : 1;
  const railSongs: SongRecord[] = Array.from({ length: repeats }, () => songs).flat();
  const marqueeDuration = `${Math.max(20, railSongs.length * SECONDS_PER_CARD)}s`;

  const renderCard = (song: SongRecord, key: string, interactive: boolean) => (
    <article
      key={key}
      className="marquee-card group relative liquid-glass rounded-2xl overflow-hidden p-5 mr-6 w-[280px] sm:w-[320px] shrink-0 flex flex-col justify-between bg-black/40 border border-white/15 hover:border-white/40"
    >
      {/* Cover Art */}
      <div className="relative h-56 sm:h-64 w-full rounded-xl overflow-hidden mb-5 bg-black/60 border border-white/10 flex items-center justify-center">
        {song.cover_url ? (
          <img
            src={song.cover_url}
            alt={song.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-white/40">
            <Music className="w-12 h-12" />
            <span className="text-[10px] uppercase tracking-widest">Echo Archive</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* Play Button Overlay */}
        <button
          onClick={() => onSelectSong(song)}
          tabIndex={interactive ? undefined : -1}
          className="absolute inset-0 m-auto h-14 w-14 rounded-full bg-white/90 text-[#410C01] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 hover:scale-110 shadow-2xl"
          aria-label={`Play ${song.title}`}
        >
          <Play className="w-6 h-6 fill-[#410C01] ml-1" />
        </button>
      </div>

      {/* Song Meta */}
      <div className="space-y-4 flex-grow flex flex-col justify-between">
        <div>
          <h3 className="font-arsenica text-2xl text-white tracking-wide group-hover:text-white/90 transition-colors">
            {song.title}
          </h3>
          <p className="font-inter text-xs text-white/60 uppercase tracking-wider mt-1">
            {song.artist}
          </p>

          {/* AI Art Description */}
          {song.ai_art_description && (
            <p className="font-arsenica italic text-sm text-white/80 mt-3 leading-snug line-clamp-3">
              &ldquo;{song.ai_art_description}&rdquo;
            </p>
          )}
        </div>

        {/* Bottom Action */}
        <div className="pt-4 border-t border-white/15 flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-widest text-white/50 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-amber-300" /> {getSongTag(song)}
          </span>
          <button
            onClick={() => onSelectSong(song)}
            tabIndex={interactive ? undefined : -1}
            className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-medium text-white/85 group-hover:text-white transition-colors"
          >
            <Music2 className="w-3.5 h-3.5" /> Play Song
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <section id="library" className="relative overflow-hidden bg-[#410C01] text-white py-24 sm:py-32">
      {/* Header */}
      <div className="max-w-4xl mx-auto text-center space-y-4 mb-16 sm:mb-20 px-4 sm:px-12 md:px-20 lg:px-28">
        <span className="text-xs sm:text-sm font-medium uppercase tracking-[0.35em] text-white/70 block flex items-center justify-center gap-2">
          Supabase Echo Database
          <button
            onClick={fetchSongs}
            className="h-6 w-6 rounded-full liquid-glass flex items-center justify-center text-white/70 hover:text-white transition-colors ml-1"
            title="Refresh Library"
          >
            <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </span>
        <h2 className="font-arsenica text-4xl sm:text-6xl lg:text-7xl tracking-wide text-white">
          The Song Library
        </h2>
        <p className="font-inter text-xs sm:text-sm lg:text-base text-white/70 max-w-xl mx-auto leading-relaxed">
          Explore your curated archive of high-fidelity sound &amp; synced lyrics.
        </p>
      </div>

      {/* Library Marquee or Clean Empty State */}
      {songs.length > 0 ? (
        <div className="marquee-viewport marquee-fade marquee-depth scrollbar-hidden relative w-full overflow-hidden">
          {/* Emerald light travelling the length of the rail. */}
          <div className="marquee-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 z-10" />

          <div className="marquee-track flex w-max py-4" style={{ animationDuration: marqueeDuration }}>
            {/* Copy 1 — the real, readable content. */}
            <div className="flex shrink-0">
              {railSongs.map((song, idx) => renderCard(song, `a-${song.id || song.title}-${idx}`, true))}
            </div>

            {/* Copy 2 — identical width, purely so translateX(-50%) wraps seamlessly. */}
            <div className="flex shrink-0" aria-hidden="true">
              {railSongs.map((song, idx) => renderCard(song, `b-${song.id || song.title}-${idx}`, false))}
            </div>
          </div>
        </div>
      ) : (
        <div className="px-4 sm:px-12 md:px-20 lg:px-28">
          <div className="max-w-xl mx-auto text-center liquid-glass bg-black/40 border border-white/20 rounded-3xl p-12 space-y-4">
            <Music className="w-10 h-10 text-emerald-400 mx-auto animate-pulse" />
            <h3 className="font-arsenica text-2xl text-white">
              Library is Clean &amp; Ready
            </h3>
            <p className="font-inter text-xs text-white/70 leading-relaxed">
              Search any song in the curator form above to add fresh, high-fidelity tracks into your personal library!
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
