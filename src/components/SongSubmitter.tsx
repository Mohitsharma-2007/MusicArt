import { useState, useEffect, useRef, type FormEvent } from 'react';
import { Music, PlusCircle, CheckCircle2, Loader2, Search, Radio, Sparkles } from 'lucide-react';
import { supabase, type SongRecord } from '../lib/supabase';
import { fetchRealSyncedLyrics } from '../lib/lyrics';
import { searchJioSaavnSongs, type JioSaavnSong } from '../lib/jiosaavn';

interface SongSubmitterProps {
  onSongAdded: (song: SongRecord) => void;
}

/** Legacy placeholder line; must never be written into `songs.synced_lyrics`. */
const LYRICS_SENTINEL = 'Lyrics unavailable for this track.';

export const SongSubmitter = ({ onSongAdded }: SongSubmitterProps) => {
  const [songInput, setSongInput] = useState('');
  const [artistInput, setArtistInput] = useState('');
  const [selectedCoverUrl, setSelectedCoverUrl] = useState('');
  const [selectedAudioUrl, setSelectedAudioUrl] = useState('');
  const [selectedDuration, setSelectedDuration] = useState<number>(180);

  const [suggestions, setSuggestions] = useState<JioSaavnSong[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const autocompleteRef = useRef<HTMLDivElement>(null);

  // Live debounced track search: Sends ONLY the pure song title string
  useEffect(() => {
    const pureSongName = songInput.trim();
    if (!pureSongName || pureSongName.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchJioSaavnSongs(pureSongName);
        if (results.length > 0) {
          setSuggestions(results);
          setShowSuggestions(true);
        } else {
          setSuggestions([]);
          setShowSuggestions(false);
        }
      } catch {
        setSuggestions([]);
        setShowSuggestions(false);
      } finally {
        setIsSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [songInput]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (autocompleteRef.current && !autocompleteRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Autofill all form fields upon selecting a suggestion
  const handleSelectSuggestion = (s: JioSaavnSong) => {
    setSongInput(s.title);
    setArtistInput(s.artist);
    setSelectedCoverUrl(s.coverUrl);
    setSelectedAudioUrl(s.audioUrl320);
    setSelectedDuration(s.durationSeconds);
    setShowSuggestions(false);
  };

  const generateAiArtDescription = (title: string, artist: string): string => {
    return `An evocative visual canvas synthesizing high-fidelity sound and emotion, capturing ${title} by ${artist}. Deep acoustic reverberations dissolve into dark editorial stillness.`;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const pureSongName = songInput.trim();
    if (!pureSongName) return;

    setIsSubmitting(true);
    setSuccessMessage(null);

    let title = pureSongName;
    // `artist` is the DB display value and may fall back to a placeholder; `lookupArtist` is the
    // real user/search-derived name and stays empty rather than poisoning the lyrics lookup.
    let lookupArtist = artistInput.trim();
    let artist = lookupArtist || 'Echo Artist';
    let audioUrl = selectedAudioUrl;
    let coverUrl = selectedCoverUrl;

    // Fetch ONLY by pure song name query if audio URL was not previously selected
    if (!audioUrl || !audioUrl.endsWith('.mp4')) {
      const searchRes = await searchJioSaavnSongs(pureSongName);
      if (searchRes.length > 0) {
        audioUrl = searchRes[0].audioUrl320;
        if (!coverUrl) coverUrl = searchRes[0].coverUrl;
        if (!artistInput) {
          artist = searchRes[0].artist;
          lookupArtist = searchRes[0].artist;
        }
        if (!title) title = searchRes[0].title;
      }
    }

    if (!audioUrl || !audioUrl.startsWith('http')) {
      audioUrl = 'https://aac.saavncdn.com/450/f467e05e2825cec2203546333e0d0550_320.mp4';
    }

    const aiArt = generateAiArtDescription(title, artist);
    const realLyrics = await fetchRealSyncedLyrics(lookupArtist, title, selectedDuration);

    // Never persist an empty snapshot or the legacy sentinel: the player refetches at play time.
    const isUsableLyrics =
      realLyrics.length > 0 && realLyrics[0]?.text?.trim() !== LYRICS_SENTINEL;

    const newSong: SongRecord = {
      title,
      artist,
      mood: 'Acoustic',
      audio_url: audioUrl,
      youtube_id: encodeURIComponent(`${title} ${artist}`),
      youtube_url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`,
      cover_url: coverUrl || '',
      ai_art_description: aiArt,
      synced_lyrics: isUsableLyrics ? realLyrics : [],
      genre: 'Echo HQ Stream',
      duration_seconds: selectedDuration,
    };

    try {
      const { data, error } = await supabase
        .from('songs')
        .insert([newSong])
        .select()
        .single();

      if (error) {
        console.error('Error inserting song into Supabase:', error);
      }

      await supabase.from('user_queries').insert([
        {
          query_text: pureSongName,
          mood: 'Acoustic',
          song_title: title,
          ai_generated_art: aiArt,
        },
      ]);

      const inserted = data || newSong;
      onSongAdded(inserted);
      setSuccessMessage(`"${title}" added & playing high-fidelity sound!`);

      setSongInput('');
      setArtistInput('');
      setSelectedCoverUrl('');
      setSelectedAudioUrl('');
    } catch (err) {
      console.error(err);
      onSongAdded(newSong);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setSuccessMessage(null), 5000);
    }
  };

  return (
    <section id="submit" className="relative bg-[#410C01] text-white py-24 sm:py-32 px-4 sm:px-12 md:px-20 lg:px-28">
      <div className="max-w-3xl mx-auto liquid-glass bg-black/40 border border-white/20 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs uppercase tracking-[0.35em] text-emerald-400 font-medium flex items-center justify-center gap-2">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" /> Echo High-Fidelity Audio Engine
          </span>
          <h2 className="font-arsenica text-3xl sm:text-5xl tracking-wide text-white">
            Curate the Song of the Day
          </h2>
          <p className="font-inter text-xs sm:text-sm text-white/70 max-w-lg mx-auto leading-relaxed">
            Search any song title to autofill high-quality audio streams, real synced lyrics, and AI Art descriptions.
          </p>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="flex items-center gap-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-200 text-xs sm:text-sm px-4 py-3 rounded-xl animate-fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-5">
            {/* Input 1: Song Name with Live Autofill */}
            <div className="relative" ref={autocompleteRef}>
              <label className="block text-[11px] uppercase tracking-[0.2em] font-medium text-white/80 mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-amber-400" /> Song Name &amp; Autofill *
                </span>
                {isSearching && <span className="text-[10px] text-emerald-300 animate-pulse">Searching Library...</span>}
              </label>
              <input
                type="text"
                value={songInput}
                onChange={(e) => setSongInput(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                placeholder="Type song title for instant autofill (e.g. Barsaat, Guitar Sikhda, Tum Hi Ho...)"
                required
                className="w-full liquid-glass bg-white/5 border border-white/20 rounded-xl px-4 py-3.5 text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/60 focus:bg-white/10 transition-all font-inter"
              />

              {/* Autocomplete Dropdown Cards */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-50 mt-2 liquid-glass bg-black/95 border border-white/20 rounded-2xl p-2 shadow-2xl space-y-1 backdrop-blur-xl max-h-64 overflow-y-auto">
                  {suggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectSuggestion(item);
                      }}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/15 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.coverUrl ? (
                          <img
                            src={item.coverUrl}
                            alt={item.title}
                            className="w-10 h-10 rounded-lg object-cover border border-white/20 shrink-0"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-white/10 border border-white/20 shrink-0 flex items-center justify-center">
                            <Music className="w-5 h-5 text-white/50" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate font-inter">
                            {item.title}
                          </p>
                          <p className="text-[10px] text-white/60 truncate font-inter mt-0.5">
                            {item.artist} &bull; <span className="text-amber-300/80">{item.album}</span>
                          </p>
                        </div>
                      </div>

                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full font-inter shrink-0 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" /> Autofill
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Input 2: Artist Name */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] font-medium text-white/70 mb-2 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-white/50" /> Artist Name
              </label>
              <input
                type="text"
                value={artistInput}
                onChange={(e) => setArtistInput(e.target.value)}
                placeholder="e.g. Diljit Dosanjh, JVKE, Arijit Singh"
                className="w-full liquid-glass bg-white/5 border border-white/20 rounded-xl px-4 py-3 text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/60 focus:bg-white/10 transition-all font-inter"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-full liquid-glass border border-emerald-500/40 bg-emerald-500/10 py-4 text-xs uppercase tracking-[0.25em] font-inter text-emerald-200 flex items-center justify-center gap-2 hover:bg-emerald-500 hover:text-black transition-all duration-300 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processing High-Fidelity Audio...
              </>
            ) : (
              <>
                <PlusCircle className="w-4 h-4" /> Save Song &amp; Load Audio
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
};
