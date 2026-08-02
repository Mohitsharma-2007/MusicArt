import { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Radio,
  Disc,
  Maximize2,
  Minimize2,
  ChevronUp,
  Music,
} from 'lucide-react';
import type { SongRecord } from '../lib/supabase';
import { searchJioSaavnSongs } from '../lib/jiosaavn';
import { fetchLyrics, type LyricsResult, type SyncedLyricLine } from '../lib/lyrics';

interface MusicPlayerProps {
  currentSong: SongRecord | null;
  onNextSong?: () => void;
  onPrevSong?: () => void;
}

const DEFAULT_FALLBACK_AUDIO = 'https://aac.saavncdn.com/450/f467e05e2825cec2203546333e0d0550_320.mp4';

/** Legacy placeholder frozen into `songs.synced_lyrics` by the old submit-time fetcher. */
const LYRICS_SENTINEL = 'Lyrics unavailable for this track.';

const SKELETON_WIDTHS = ['w-3/4', 'w-1/2', 'w-5/6', 'w-2/3', 'w-4/5', 'w-1/3'];

type LyricsStatus = 'idle' | 'loading' | 'ready' | 'empty';

interface LyricsPanelProps {
  variant: 'main' | 'ambient';
  status: LyricsStatus;
  lines: SyncedLyricLine[];
  synced: boolean;
  activeIndex: number;
  containerRef: { current: HTMLDivElement | null };
  lineRefs: { current: (HTMLParagraphElement | null)[] };
  onLineSelect: (time: number) => void;
}

/**
 * Single renderer for all four lyric states, shared by the main panel and Ambient Mode.
 */
const LyricsPanel = ({
  variant,
  status,
  lines,
  synced,
  activeIndex,
  containerRef,
  lineRefs,
  onLineSelect,
}: LyricsPanelProps) => {
  const isAmbient = variant === 'ambient';

  // `relative` matters: the auto-scroll effect reads `offsetTop`, which is measured
  // from the nearest positioned ancestor. Without it the offsetParent is the outer
  // glass card and every centering calculation is skewed by the card's padding.
  const scrollBase = ['relative h-full w-full', isAmbient ? 'px-4' : 'px-2'].join(' ');

  const stackSpacing = isAmbient ? 'space-y-8' : 'space-y-6';

  // Pinned to the top of the card instead of being the first flex child, so it
  // cannot push the vertically centered lyric stack off-centre.
  const badgeClass =
    'absolute top-0 left-1/2 -translate-x-1/2 z-20 text-[10px] uppercase tracking-[0.2em] text-white/40 pointer-events-none';

  // Stagger, capped so a 120-line song does not take 4 seconds to finish painting.
  const entryDelay = (index: number) => `${Math.min(index * 30, 400)}ms`;

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="relative z-10 h-full w-full">
        <span className={badgeClass}>Loading lyrics</span>
        <div
          className={`${scrollBase} ${stackSpacing} overflow-hidden lyrics-fade flex flex-col items-center justify-center`}
        >
          {SKELETON_WIDTHS.map((width, index) => (
            <div
              key={index}
              className={`shrink-0 mx-auto animate-pulse bg-white/10 rounded ${width} ${
                isAmbient ? 'h-7 sm:h-9' : 'h-4 sm:h-5'
              }`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (status === 'empty' || lines.length === 0) {
    return (
      <div className="relative z-10 h-full w-full">
        <div className={`${scrollBase} flex flex-col items-center justify-center text-center gap-3`}>
          <Music className={`text-emerald-400/60 ${isAmbient ? 'w-10 h-10' : 'w-7 h-7'}`} />
          <p className={`font-inter text-white/50 ${isAmbient ? 'text-base' : 'text-sm'}`}>
            No lyrics found for this track.
          </p>
        </div>
      </div>
    );
  }

  /**
   * Distance from the active line, used for the three-tier depth ramp.
   * Before the first lyric starts (`activeIndex === -1`) nothing is active, so the
   * opening lines are treated as "near" rather than being dimmed to the far tier.
   */
  const distanceFromActive = (index: number) =>
    activeIndex < 0 ? index + 1 : Math.abs(index - activeIndex);

  // Remounts the stack when a new song's lyrics arrive so the entry animation replays.
  const stackKey = `${lines.length}:${lines[0]?.text ?? ''}`;

  return (
    <div className="relative z-10 h-full w-full">
      {!synced && <span className={badgeClass}>Unsynced lyrics</span>}

      <div
        ref={containerRef}
        className={`${scrollBase} overflow-y-auto scrollbar-hidden lyrics-fade flex flex-col`}
      >
        {/*
          Half-viewport spacers give the first and last lines room to actually reach
          the middle of the card. The parent's `scrollTo` math clamps at
          `Math.max(0, ...)`, so without these the opening lines can never centre.
          They sit OUTSIDE the mapped list, so `lineRefs` index mapping is untouched.
        */}
        {synced && <div aria-hidden="true" className="shrink-0 h-1/2" />}

        <div
          key={stackKey}
          className={`flex flex-col ${stackSpacing} ${
            synced ? 'shrink-0' : 'min-h-full justify-center py-8'
          }`}
        >
          {lines.map((lyric, index) => {
            // Untimed lyrics: uniform, non-interactive, never highlighted.
            if (!synced) {
              return (
                <p
                  key={index}
                  style={{ animationDelay: entryDelay(index) }}
                  className={`lyric-in text-center ${
                    isAmbient
                      ? 'font-arsenica text-white/70 text-lg sm:text-2xl leading-relaxed'
                      : 'font-inter text-white/70 text-sm sm:text-base leading-relaxed'
                  }`}
                >
                  {lyric.text}
                </p>
              );
            }

            const distance = distanceFromActive(index);
            const tone = distance === 0 ? 'active' : distance <= 2 ? 'near' : 'far';

            const ambientTone =
              tone === 'active'
                ? 'text-white font-bold text-2xl sm:text-4xl opacity-100 scale-[1.03] blur-0 drop-shadow-[0_0_25px_rgba(255,255,255,0.95)]'
                : tone === 'near'
                  ? 'text-white/55 text-lg sm:text-2xl opacity-75 scale-100 blur-[0.4px] drop-shadow-none hover:text-white/85'
                  : 'text-white/25 text-lg sm:text-2xl opacity-35 scale-100 blur-[1.2px] drop-shadow-none hover:text-white/60';

            const mainTone =
              tone === 'active'
                ? 'text-white font-bold text-lg sm:text-xl lg:text-2xl opacity-100 scale-[1.02] blur-0 drop-shadow-[0_0_18px_rgba(255,255,255,0.85)]'
                : tone === 'near'
                  ? 'text-white/60 text-sm sm:text-base opacity-75 scale-100 blur-[0.3px] drop-shadow-none hover:text-white/85'
                  : 'text-white/30 text-sm sm:text-base opacity-35 scale-100 blur-[0.9px] drop-shadow-none hover:text-white/60';

            return (
              <p
                key={index}
                ref={(el) => {
                  lineRefs.current[index] = el;
                }}
                onClick={() => onLineSelect(lyric.time)}
                style={{ animationDelay: entryDelay(index) }}
                className={`lyric-in lyric-line cursor-pointer text-center leading-relaxed ${
                  isAmbient ? `font-arsenica ${ambientTone}` : mainTone
                }`}
              >
                {lyric.text}
              </p>
            );
          })}
        </div>

        {synced && <div aria-hidden="true" className="shrink-0 h-1/2" />}
      </div>
    </div>
  );
};

export const MusicPlayer = ({ currentSong, onNextSong, onPrevSong }: MusicPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(180);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(0.85);

  // Playback engine mode ('audio' direct 320kbps vs 'video' fallback)
  const [playerMode, setPlayerMode] = useState<'audio' | 'youtube'>('audio');
  const [activeAudioSource, setActiveAudioSource] = useState<string>('');
  const [coverUrl, setCoverUrl] = useState<string>('');
  const [isRecoveringAudio, setIsRecoveringAudio] = useState<boolean>(false);

  // UI Feature States
  const [isAmbientMode, setIsAmbientMode] = useState<boolean>(false);
  const [isMainPlayerVisible, setIsMainPlayerVisible] = useState<boolean>(true);

  // Lyrics are resolved at PLAY time, never read as gospel from the stored row
  const [lyricsResult, setLyricsResult] = useState<LyricsResult | null>(null);
  const [lyricsStatus, setLyricsStatus] = useState<LyricsStatus>('idle');

  const playerSectionRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const lyricsContainerRef = useRef<HTMLDivElement>(null);
  const ambientLyricsRef = useRef<HTMLDivElement>(null);
  const lyricLineRefs = useRef<(HTMLParagraphElement | null)[]>([]);
  const ambientLyricLineRefs = useRef<(HTMLParagraphElement | null)[]>([]);

  const song = currentSong;

  // Embedded YouTube URL (used ONLY if direct 320kbps audio fails to load)
  const youtubeEmbedUrl = song
    ? song.youtube_id && song.youtube_id.length === 11
      ? `https://www.youtube-nocookie.com/embed/${song.youtube_id}?enablejsapi=1&autoplay=1`
      : `https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(
          `${song.title} ${song.artist}`
        )}&enablejsapi=1&autoplay=1`
    : '';

  // IntersectionObserver to detect when user scrolls past main player
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsMainPlayerVisible(entry.isIntersecting);
      },
      { threshold: 0.15 }
    );

    if (playerSectionRef.current) {
      observer.observe(playerSectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Update audio source & cover artwork when active song changes
  useEffect(() => {
    if (song) {
      const initialUrl = song.audio_url || DEFAULT_FALLBACK_AUDIO;
      setActiveAudioSource(initialUrl);
      setCoverUrl(song.cover_url || '');
      setPlayerMode('audio');
      setCurrentTime(0);
      setIsPlaying(true);

      if (audioRef.current && initialUrl) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {
          attemptLiveAudioRecovery(song.title);
        });
      }
    } else {
      setActiveAudioSource('');
      setCoverUrl('');
      setIsPlaying(false);
    }
  }, [song]);

  // Resolve lyrics at PLAY time. Stored rows are only an optimistic seed.
  useEffect(() => {
    const title = song?.title;
    const artist = song?.artist;

    lyricLineRefs.current = [];
    ambientLyricLineRefs.current = [];

    if (!title) {
      setLyricsResult(null);
      setLyricsStatus('idle');
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    const stored = song?.synced_lyrics;
    const hasUsableStored =
      Array.isArray(stored) &&
      stored.length > 0 &&
      stored[0]?.text?.trim() !== LYRICS_SENTINEL;

    // Optimistic paint from the stored snapshot; the fresh fetch may still replace it.
    if (hasUsableStored) {
      setLyricsResult({ lines: stored, synced: false, source: 'none', instrumental: false });
      setLyricsStatus('ready');
    } else {
      setLyricsResult(null);
      setLyricsStatus('loading');
    }

    void (async () => {
      const result = await fetchLyrics(artist ?? '', title, {
        durationSeconds: song?.duration_seconds,
        album: song?.album,
        signal: controller.signal,
      });

      if (cancelled) return;

      // Stored rows carry fake evenly-spaced timings, so a real hit always wins.
      if (result.lines.length > 0) {
        setLyricsResult(result);
        setLyricsStatus('ready');
      } else if (!hasUsableStored) {
        setLyricsResult(result);
        setLyricsStatus('empty');
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song?.id, song?.title, song?.artist]);

  // Sync HTML5 Audio element volume & mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  // Live Audio Stream Recovery Engine: Fetches fresh 320kbps stream if audio URL throws 404
  const attemptLiveAudioRecovery = async (trackTitle: string) => {
    if (isRecoveringAudio) return;
    setIsRecoveringAudio(true);

    try {
      const results = await searchJioSaavnSongs(trackTitle);
      if (results.length > 0 && results[0].audioUrl320) {
        const freshUrl = results[0].audioUrl320;
        setActiveAudioSource(freshUrl);
        if (results[0].coverUrl && !coverUrl) {
          setCoverUrl(results[0].coverUrl);
        }
        setPlayerMode('audio');
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          await audioRef.current.play();
        }
        setIsRecoveringAudio(false);
        return;
      }
    } catch {}

    // Fallback to default working stream before switching mode
    if (activeAudioSource !== DEFAULT_FALLBACK_AUDIO) {
      setActiveAudioSource(DEFAULT_FALLBACK_AUDIO);
      setPlayerMode('audio');
      if (audioRef.current) {
        audioRef.current.play().catch(() => {
          setPlayerMode('youtube');
          sendYoutubeCommand('playVideo');
        });
      }
    } else {
      setPlayerMode('youtube');
      sendYoutubeCommand('playVideo');
    }
    setIsRecoveringAudio(false);
  };

  const handleAudioError = () => {
    if (song) {
      attemptLiveAudioRecovery(song.title);
    }
  };

  const sendYoutubeCommand = (func: string, args: any = '') => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    }
  };

  const togglePlay = () => {
    if (!song) return;

    if (isPlaying) {
      setIsPlaying(false);
      if (audioRef.current) audioRef.current.pause();
      sendYoutubeCommand('pauseVideo');
    } else {
      setIsPlaying(true);
      if (playerMode === 'audio' && audioRef.current) {
        audioRef.current.play().catch(() => {
          attemptLiveAudioRecovery(song.title);
        });
      } else {
        sendYoutubeCommand('playVideo');
      }
    }
  };

  const handleAudioTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (audioRef.current.duration && !isNaN(audioRef.current.duration)) {
        setDuration(audioRef.current.duration);
      }
    }
  };

  const handleScrub = (newTime: number) => {
    setCurrentTime(newTime);
    if (audioRef.current && playerMode === 'audio') {
      audioRef.current.currentTime = newTime;
    }
    sendYoutubeCommand('seekTo', [newTime, true]);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    setIsMuted(false);
    if (audioRef.current) audioRef.current.volume = newVol;
  };

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    if (audioRef.current) audioRef.current.muted = nextMute;
    sendYoutubeCommand(nextMute ? 'mute' : 'unMute');
  };

  const syncedLyrics = lyricsResult?.lines ?? [];
  const isSynced = lyricsResult?.synced === true;

  /**
   * Lines are sorted ascending by time, so the active line is the last one that has started.
   * Returns -1 before the first lyric begins, or whenever lyrics are untimed.
   */
  const getActiveLyricIndex = () => {
    if (!isSynced) return -1;
    let activeIndex = -1;
    for (let i = 0; i < syncedLyrics.length; i++) {
      if (syncedLyrics[i].time > currentTime) break;
      activeIndex = i;
    }
    return activeIndex;
  };

  const activeLyricIdx = getActiveLyricIndex();

  // Scroll ONLY the lyrics container div internally WITHOUT hijacking page scroll!
  useEffect(() => {
    if (!isSynced || activeLyricIdx < 0) return;

    const activeEl = lyricLineRefs.current[activeLyricIdx];
    const containerEl = lyricsContainerRef.current;
    if (activeEl && containerEl) {
      const topOffset = activeEl.offsetTop - containerEl.clientHeight / 2 + activeEl.clientHeight / 2;
      containerEl.scrollTo({
        top: Math.max(0, topOffset),
        behavior: 'smooth',
      });
    }

    const ambientActiveEl = ambientLyricLineRefs.current[activeLyricIdx];
    const ambientContainerEl = ambientLyricsRef.current;
    if (ambientActiveEl && ambientContainerEl) {
      const ambientTopOffset =
        ambientActiveEl.offsetTop - ambientContainerEl.clientHeight / 2 + ambientActiveEl.clientHeight / 2;
      ambientContainerEl.scrollTo({
        top: Math.max(0, ambientTopOffset),
        behavior: 'smooth',
      });
    }
  }, [activeLyricIdx, isSynced]);

  const handleLyricSelect = (time: number) => {
    handleScrub(time);
    if (!isPlaying) togglePlay();
  };

  const scrollToPlayer = () => {
    playerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (!song) {
    return (
      <section
        id="player"
        ref={playerSectionRef}
        className="relative bg-[#410C01] text-white py-24 sm:py-32 px-4 sm:px-10 lg:px-20 overflow-hidden"
      >
        <div className="max-w-4xl mx-auto text-center liquid-glass bg-black/50 border border-white/20 rounded-3xl p-12 space-y-6">
          <Music className="w-12 h-12 text-emerald-400 mx-auto animate-pulse" />
          <h2 className="font-arsenica text-3xl sm:text-4xl text-white">
            No Active Track Loaded
          </h2>
          <p className="font-inter text-sm text-white/70 max-w-md mx-auto">
            Select a song from the library above or submit a new track to experience high-fidelity sound &amp; synced lyrics.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      id="player"
      ref={playerSectionRef}
      className="relative bg-[#410C01] text-white py-24 sm:py-32 px-4 sm:px-10 lg:px-20 overflow-hidden"
    >
      {/* Background Audio Stream Element */}
      <audio
        ref={audioRef}
        src={activeAudioSource || undefined}
        onTimeUpdate={handleAudioTimeUpdate}
        onError={handleAudioError}
        onEnded={() => setIsPlaying(false)}
        preload="auto"
      />

      {/* Main Player Component Container */}
      <div className="max-w-6xl mx-auto relative">
        <div className="relative liquid-glass bg-black/60 border border-white/20 rounded-3xl p-6 sm:p-10 shadow-2xl overflow-hidden">
          {/* Player Header */}
          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-white/10 mb-8">
            <div className="flex items-center gap-3">
              <Radio className={`w-5 h-5 text-emerald-400 ${isPlaying ? 'animate-pulse' : ''}`} />
              <div>
                <span className="text-[10px] font-inter uppercase tracking-[0.3em] text-emerald-400/90 block flex items-center gap-2 font-medium">
                  {playerMode === 'audio' ? 'Lossless 320kbps Studio Engine' : 'Echo HD Stream Engine'}{' '}
                  {isPlaying && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />}
                </span>
                <h3 className="font-arsenica text-xl text-white tracking-wide">
                  Now Playing
                </h3>
              </div>
            </div>

            {/* Top Toolbar Action Buttons */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={() => setIsAmbientMode(true)}
                className="px-3.5 py-1.5 rounded-full text-[10px] uppercase tracking-[0.15em] font-medium liquid-glass bg-emerald-500/20 text-emerald-200 border border-emerald-500/40 hover:bg-emerald-500 hover:text-black transition-all flex items-center gap-1.5 shadow-[0_0_15px_rgba(52,211,153,0.2)]"
              >
                <Maximize2 className="w-3.5 h-3.5" /> Fullscreen Ambient Mode
              </button>
            </div>
          </div>

          {/* Player Grid: Cover Artwork + Synced Lyrics */}
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column (Cover Artwork) */}
            <div className="lg:col-span-5 flex flex-col items-center text-center space-y-5">
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-2xl overflow-hidden shadow-2xl border border-white/20 group bg-black/80 flex items-center justify-center">
                {playerMode === 'youtube' ? (
                  <iframe
                    ref={iframeRef}
                    src={youtubeEmbedUrl}
                    title={song.title}
                    className="w-full h-full object-cover rounded-2xl"
                    allow="autoplay; encrypted-media; fullscreen"
                  />
                ) : (
                  <>
                    {coverUrl ? (
                      <img
                        src={coverUrl}
                        alt={song.title}
                        className={`w-full h-full object-cover transition-transform duration-700 ${isPlaying ? 'scale-105' : 'group-hover:scale-105'}`}
                        onError={() => setCoverUrl('')}
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-3 text-white/40">
                        <Disc className={`w-16 h-16 text-emerald-400/80 ${isPlaying ? 'animate-spin' : ''}`} />
                        <span className="text-xs font-arsenica text-white/60 tracking-wider">JioSaavn Studio</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80" />
                  </>
                )}

                {/* Spinning Vinyl Badge */}
                {isPlaying && playerMode === 'audio' && (
                  <div className="absolute top-3 right-3 p-2 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-emerald-400 animate-spin [animation-duration:4s]">
                    <Disc className="w-5 h-5" />
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-arsenica text-2xl sm:text-3xl text-white tracking-wide">
                  {song.title}
                </h3>
                <p className="font-inter text-xs sm:text-sm text-white/60 uppercase tracking-widest mt-1">
                  {song.artist}
                </p>
              </div>

              {/* AI Art Description */}
              {song.ai_art_description && (
                <div className="liquid-glass bg-white/5 border border-white/10 rounded-xl p-4 text-xs font-arsenica italic text-white/80 max-w-sm leading-relaxed">
                  &ldquo;{song.ai_art_description}&rdquo;
                </div>
              )}
            </div>

            {/* Right Column (Synced Lyrics Display - Internal Scroll Only) */}
            <div className="lg:col-span-7 h-80 sm:h-96 relative liquid-glass lyrics-card-glow bg-black/40 border border-white/15 rounded-2xl py-6 sm:py-8 px-4 sm:px-6 flex flex-col overflow-hidden">
              <LyricsPanel
                variant="main"
                status={lyricsStatus}
                lines={syncedLyrics}
                synced={isSynced}
                activeIndex={activeLyricIdx}
                containerRef={lyricsContainerRef}
                lineRefs={lyricLineRefs}
                onLineSelect={handleLyricSelect}
              />
            </div>
          </div>

          {/* Bottom Player Controls */}
          <div className="relative z-10 pt-8 mt-8 border-t border-white/10 space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-inter text-white/50 tracking-wider">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={duration || 180}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={onPrevSong}
                  className="text-white/70 hover:text-white transition-colors"
                  aria-label="Previous Song"
                >
                  <SkipBack className="w-5 h-5" />
                </button>

                <button
                  onClick={togglePlay}
                  className="h-12 w-12 rounded-full bg-emerald-400 text-black flex items-center justify-center shadow-[0_0_20px_rgba(52,211,153,0.4)] hover:scale-105 transition-all duration-200"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause className="w-5 h-5 fill-black" />
                  ) : (
                    <Play className="w-5 h-5 fill-black ml-0.5" />
                  )}
                </button>

                <button
                  onClick={onNextSong}
                  className="text-white/70 hover:text-white transition-colors"
                  aria-label="Next Song"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>

              {/* Volume Slider */}
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleMute}
                  className="text-white/70 hover:text-white transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-emerald-400" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-20 sm:w-28 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FULLSCREEN AMBIENT MODE OVERLAY */}
      {isAmbientMode && (
        <div className="fixed inset-0 z-50 bg-[#410C01]/95 backdrop-blur-3xl p-6 sm:p-12 flex flex-col justify-between overflow-hidden animate-fade-in">
          {/* Ambient Header */}
          <div className="flex items-center justify-between z-10">
            <div className="flex items-center gap-3">
              <Disc className={`w-6 h-6 text-emerald-400 ${isPlaying ? 'animate-spin' : ''}`} />
              <span className="font-arsenica text-xl text-white tracking-widest uppercase">
                Echo Ambient Experience
              </span>
            </div>

            <button
              onClick={() => setIsAmbientMode(false)}
              className="p-3 rounded-full liquid-glass bg-white/10 hover:bg-white/20 text-white transition-all border border-white/20 flex items-center gap-2 text-xs uppercase tracking-widest"
            >
              <Minimize2 className="w-4 h-4" /> Exit Ambient Mode
            </button>
          </div>

          {/* Ambient Center Display */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center max-w-6xl mx-auto w-full z-10 my-auto">
            {/* Giant Album Art */}
            <div className="lg:col-span-5 flex flex-col items-center text-center space-y-6">
              <div className="relative w-72 h-72 sm:w-96 sm:h-96 rounded-3xl overflow-hidden shadow-[0_0_60px_rgba(255,255,255,0.15)] border border-white/30 bg-black/80 flex items-center justify-center">
                {coverUrl ? (
                  <img
                    src={coverUrl}
                    alt={song.title}
                    className="w-full h-full object-cover scale-105 animate-pulse"
                    style={{ animationDuration: '6s' }}
                    onError={() => setCoverUrl('')}
                  />
                ) : (
                  <Disc className={`w-24 h-24 text-emerald-400/80 ${isPlaying ? 'animate-spin' : ''}`} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
              </div>

              <div>
                <h2 className="font-arsenica text-4xl sm:text-5xl text-white tracking-wide">
                  {song.title}
                </h2>
                <p className="font-inter text-sm sm:text-base text-white/60 uppercase tracking-[0.25em] mt-2">
                  {song.artist}
                </p>
              </div>
            </div>

            {/* Giant Synced Lyrics Display */}
            <div className="lg:col-span-7 h-[50vh]">
              <LyricsPanel
                variant="ambient"
                status={lyricsStatus}
                lines={syncedLyrics}
                synced={isSynced}
                activeIndex={activeLyricIdx}
                containerRef={ambientLyricsRef}
                lineRefs={ambientLyricLineRefs}
                onLineSelect={handleLyricSelect}
              />
            </div>
          </div>

          {/* Ambient Bottom Scrub & Controls */}
          <div className="max-w-4xl mx-auto w-full z-10 space-y-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs font-inter text-white/50">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={duration || 180}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleScrub(Number(e.target.value))}
                className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>

            <div className="flex items-center justify-center gap-6">
              <button onClick={onPrevSong} className="text-white/70 hover:text-white transition-colors">
                <SkipBack className="w-6 h-6" />
              </button>

              <button
                onClick={togglePlay}
                className="h-14 w-14 rounded-full bg-emerald-400 text-black flex items-center justify-center shadow-[0_0_25px_rgba(52,211,153,0.5)] hover:scale-105 transition-all"
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-black" /> : <Play className="w-6 h-6 fill-black ml-0.5" />}
              </button>

              <button onClick={onNextSong} className="text-white/70 hover:text-white transition-colors">
                <SkipForward className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MINIMIZING FLOATING DOCK PLAYER ON SCROLL */}
      {!isMainPlayerVisible && !isAmbientMode && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-2xl w-[92vw] sm:w-[85vw] md:w-[650px] liquid-glass bg-black/90 border border-white/20 rounded-full px-4 sm:px-6 py-3 shadow-[0_15px_40px_rgba(0,0,0,0.9)] backdrop-blur-2xl flex items-center justify-between gap-4 animate-fade-in">
          {/* Cover & Metadata */}
          <div className="flex items-center gap-3 min-w-0 cursor-pointer" onClick={scrollToPlayer}>
            <div className="relative w-11 h-11 rounded-full overflow-hidden border border-white/20 shrink-0 bg-black flex items-center justify-center">
              {coverUrl ? (
                <img
                  src={coverUrl}
                  alt={song.title}
                  className="w-full h-full object-cover"
                  onError={() => setCoverUrl('')}
                />
              ) : (
                <Disc className="w-5 h-5 text-emerald-400" />
              )}
              {isPlaying && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <Music className="w-4 h-4 text-emerald-400 animate-bounce" />
                </div>
              )}
            </div>

            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white truncate font-inter">
                {song.title}
              </h4>
              <p className="text-[10px] text-white/60 truncate font-inter mt-0.5">
                {song.artist}
              </p>
            </div>
          </div>

          {/* Quick Playback Controls */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={togglePlay}
              className="h-9 w-9 rounded-full bg-emerald-400 text-black flex items-center justify-center shadow-[0_0_12px_rgba(52,211,153,0.4)] hover:scale-105 transition-all"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-black" /> : <Play className="w-4 h-4 fill-black ml-0.5" />}
            </button>

            {/* Ambient Mode Trigger from Mini Dock */}
            <button
              onClick={() => setIsAmbientMode(true)}
              className="p-2 rounded-full text-white/70 hover:text-white transition-colors"
              title="Fullscreen Ambient Mode"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            {/* Scroll back to main player */}
            <button
              onClick={scrollToPlayer}
              className="p-2 rounded-full text-white/70 hover:text-white transition-colors"
              title="Scroll to Player"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
