import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { SongSubmitter } from './components/SongSubmitter';
import { MusicLibrary } from './components/MusicLibrary';
import { MusicPlayer } from './components/MusicPlayer';
import { QAndA } from './components/QAndA';
import { QuoteBanner } from './components/QuoteBanner';
import { Footer } from './components/Footer';
import { supabase, type SongRecord } from './lib/supabase';

export function App() {
  const [currentSong, setCurrentSong] = useState<SongRecord | null>(null);
  const [addedSongs, setAddedSongs] = useState<SongRecord[]>([]);

  // Fetch initial latest song from Supabase on mount
  useEffect(() => {
    const loadInitialSong = async () => {
      try {
        const { data } = await supabase
          .from('songs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1);

        if (data && data.length > 0) {
          setCurrentSong(data[0]);
        }
      } catch (err) {
        console.warn('Initial song load warning:', err);
      }
    };
    loadInitialSong();
  }, []);

  const handleSongAdded = (newSong: SongRecord) => {
    setAddedSongs((prev) => [newSong, ...prev]);
    setCurrentSong(newSong);
    const playerEl = document.getElementById('player');
    if (playerEl) {
      playerEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectSong = (song: SongRecord) => {
    setCurrentSong(song);
    const playerEl = document.getElementById('player');
    if (playerEl) {
      playerEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20 selection:text-white font-inter relative overflow-x-hidden">
      {/* Fixed Floating Navbar */}
      <Navbar />

      {/* Hero Section */}
      <Hero />

      {/* Decorative Transition Fog Layer */}
      <div className="relative z-20 -mt-16 sm:-mt-24 md:-mt-32 pointer-events-none">
        <img
          src="https://res.cloudinary.com/dy5er7kv5/image/upload/q_auto/f_auto/v1781584857/top-bg_j88wyu.png"
          alt=""
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
          className="w-full object-cover pointer-events-none"
        />
      </div>

      {/* AI Art & Song Submitter Section */}
      <SongSubmitter onSongAdded={handleSongAdded} />

      {/* Music Library Section (Supabase Backed) */}
      <MusicLibrary onSelectSong={handleSelectSong} addedSongs={addedSongs} />

      {/* Custom Media Player Section */}
      <MusicPlayer currentSong={currentSong} />

      {/* Q&A Story Section */}
      <QAndA />

      {/* Quote Banner Journal Section */}
      <QuoteBanner />

      {/* Fixed Bottom Footer */}
      <Footer />
    </div>
  );
}

export default App;
