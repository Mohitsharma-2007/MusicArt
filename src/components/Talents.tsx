import { useState, useRef } from 'react';
import { ArrowUpRight, X, Sparkles, Filter, Eye, Award } from 'lucide-react';
import { useScrollReveal } from '../hooks/useScrollReveal';

export interface Talent {
  id: string;
  name: string;
  role: string;
  category: 'All' | 'Digital & 3D' | 'Photography' | 'Sculpture' | 'Mixed Media';
  avatar: string;
  featuredWork: string;
  quote: string;
  bio: string;
  exhibitsCount: number;
  location: string;
  recentWorks: string[];
}

const TALENTS_DATA: Talent[] = [
  {
    id: 'maren-vance',
    name: 'Maren Vance',
    role: 'Virtual Architect & Curator',
    category: 'Digital & 3D',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=800&auto=format&fit=crop',
    featuredWork: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=1200&auto=format&fit=crop',
    quote: 'Creating structure out of post-digital stillness.',
    bio: 'Maren Vance bridges classical spatial design with virtual exhibition architecture. Her work has been showcased in international modern art biennials and digital retrospectives.',
    exhibitsCount: 14,
    location: 'Berlin / Paris',
    recentWorks: [
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop',
    ],
  },
  {
    id: 'soren-lindqvist',
    name: 'Soren Lindqvist',
    role: 'Spatial Sculptor & Light Artist',
    category: 'Sculpture',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=800&auto=format&fit=crop',
    featuredWork: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=1200&auto=format&fit=crop',
    quote: 'Weightless forms inhabiting heavy, quiet spaces.',
    bio: 'Soren explores tension between physical weight and luminous geometry. His monolithic installations challenge perceived boundaries of physical gravity.',
    exhibitsCount: 19,
    location: 'Copenhagen',
    recentWorks: [
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=600&auto=format&fit=crop',
    ],
  },
  {
    id: 'elena-rostova',
    name: 'Elena Rostova',
    role: 'Cinematic Photographer',
    category: 'Photography',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=800&auto=format&fit=crop',
    featuredWork: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1200&auto=format&fit=crop',
    quote: 'Capturing light where silence lingers.',
    bio: 'Elena documents abandoned architectural sanctuaries across Europe, capturing intimate stillness and ambient light gradients.',
    exhibitsCount: 22,
    location: 'Prague / Vienna',
    recentWorks: [
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=600&auto=format&fit=crop',
    ],
  },
  {
    id: 'kaelen-thorne',
    name: 'Kaelen Thorne',
    role: 'Algorithmic Canvas Artist',
    category: 'Mixed Media',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=800&auto=format&fit=crop',
    featuredWork: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1200&auto=format&fit=crop',
    quote: 'Algorithms in dialogue with human emotion.',
    bio: 'Kaelen builds generative neural systems that render organic fluid dynamics, blurring the line between code and classical oil technique.',
    exhibitsCount: 11,
    location: 'London',
    recentWorks: [
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=600&auto=format&fit=crop',
    ],
  },
  {
    id: 'aria-chen',
    name: 'Aria Chen',
    role: 'Minimalist Porcelain Ceramicist',
    category: 'Sculpture',
    avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?q=80&w=800&auto=format&fit=crop',
    featuredWork: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=1200&auto=format&fit=crop',
    quote: 'Imperfect symmetry born from raw earth.',
    bio: 'Aria explores minimalist tactile geometry in unglazed porcelain, highlighting natural textures and acoustic stillness.',
    exhibitsCount: 17,
    location: 'Kyoto / New York',
    recentWorks: [
      'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=600&auto=format&fit=crop',
    ],
  },
  {
    id: 'lucas-moreau',
    name: 'Lucas Moreau',
    role: 'Chromatic Motion Painter',
    category: 'Digital & 3D',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?q=80&w=800&auto=format&fit=crop',
    featuredWork: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=1200&auto=format&fit=crop',
    quote: 'Color as a visceral, kinetic state of mind.',
    bio: 'Lucas uses high-speed particle simulation engine shaders to craft dynamic, evolving digital paintings that react to ambient gallery light.',
    exhibitsCount: 15,
    location: 'Montreal',
    recentWorks: [
      'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=600&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=600&auto=format&fit=crop',
    ],
  },
];

const CATEGORIES = ['All', 'Digital & 3D', 'Photography', 'Sculpture', 'Mixed Media'] as const;

export const Talents = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeTalent, setActiveTalent] = useState<Talent | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  useScrollReveal(containerRef);

  const filteredTalents =
    selectedCategory === 'All'
      ? TALENTS_DATA
      : TALENTS_DATA.filter((t) => t.category === selectedCategory);

  return (
    <section id="talents" ref={containerRef} className="relative bg-[#410C01] text-white py-28 sm:py-36 px-4 sm:px-12 md:px-20 lg:px-28">
      {/* Section Header */}
      <div className="max-w-4xl mx-auto text-center space-y-4 mb-16 sm:mb-20">
        <span className="reveal text-xs sm:text-sm font-medium uppercase tracking-[0.35em] text-white/70 block">
          Curated Artists
        </span>
        <h2 className="reveal font-arsenica text-4xl sm:text-6xl lg:text-7xl tracking-wide text-white">
          The Talents
        </h2>
        <p className="reveal font-inter text-xs sm:text-sm lg:text-base text-white/70 max-w-xl mx-auto leading-relaxed" style={{ animationDelay: '0.15s' }}>
          A collective of visionary makers and creators who turned a quiet season into rare, enduring art.
        </p>

        {/* Category Filters */}
        <div className="reveal flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-6" style={{ animationDelay: '0.25s' }}>
          <span className="text-white/50 text-xs mr-2 hidden sm:inline-flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-2 text-[10px] sm:text-xs uppercase tracking-[0.15em] font-medium transition-all duration-300 ${
                selectedCategory === cat
                  ? 'bg-white text-[#410C01] shadow-[0_0_20px_rgba(255,255,255,0.3)] scale-[1.03]'
                  : 'liquid-glass text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Talents Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 sm:gap-10 max-w-7xl mx-auto">
        {filteredTalents.map((talent, idx) => (
          <div
            key={talent.id}
            className="reveal group relative liquid-glass rounded-2xl overflow-hidden p-6 flex flex-col justify-between transition-all duration-500 hover:border-white/40 hover:shadow-[0_12px_40px_rgba(0,0,0,0.4)] hover:-translate-y-1"
            style={{ animationDelay: `${0.1 + idx * 0.08}s` }}
          >
            {/* Featured Artwork Backdrop Preview */}
            <div className="relative h-64 sm:h-72 w-full rounded-xl overflow-hidden mb-6">
              <img
                src={talent.featuredWork}
                alt={talent.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

              {/* Tag Category */}
              <span className="absolute top-3 left-3 bg-[#410C01]/80 backdrop-blur-md border border-white/20 text-[9px] uppercase tracking-[0.2em] font-medium px-3 py-1 rounded-full text-white/90">
                {talent.category}
              </span>

              {/* Quick View Icon */}
              <button
                onClick={() => setActiveTalent(talent)}
                className="absolute top-3 right-3 h-8 w-8 rounded-full liquid-glass flex items-center justify-center text-white/80 hover:text-white hover:scale-110 transition-all duration-200"
                aria-label={`View details for ${talent.name}`}
              >
                <Eye className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Artist Info */}
            <div className="space-y-3 flex-grow flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-arsenica text-xl sm:text-2xl text-white tracking-wide group-hover:text-white/90 transition-colors">
                    {talent.name}
                  </h3>
                  <span className="text-[10px] text-white/60 font-inter uppercase tracking-wider flex items-center gap-1">
                    <Award className="w-3 h-3 text-amber-300" /> {talent.exhibitsCount} Exhibits
                  </span>
                </div>
                <p className="font-inter text-xs text-white/60 uppercase tracking-wider mt-1">
                  {talent.role}
                </p>
                <p className="font-arsenica italic text-sm text-white/85 mt-3 leading-snug">
                  &ldquo;{talent.quote}&rdquo;
                </p>
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t border-white/15 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-widest text-white/50">
                  {talent.location}
                </span>
                <button
                  onClick={() => setActiveTalent(talent)}
                  className="flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] font-medium text-white/85 group-hover:text-white transition-colors"
                >
                  Explore Profile <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Talent Detail Modal */}
      {activeTalent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl animate-fade-in">
          <div className="relative liquid-glass bg-[#410C01]/95 border border-white/20 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-10 shadow-2xl space-y-8 text-white">
            {/* Close Button */}
            <button
              onClick={() => setActiveTalent(null)}
              className="absolute top-6 right-6 h-10 w-10 rounded-full liquid-glass flex items-center justify-center text-white/80 hover:text-white hover:scale-110 transition-all duration-200"
              aria-label="Close artist profile"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 border-b border-white/15 pb-8">
              <img
                src={activeTalent.avatar}
                alt={activeTalent.name}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-2 border-white/30 shadow-xl"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="space-y-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-arsenica text-3xl sm:text-4xl text-white tracking-wide">
                    {activeTalent.name}
                  </h3>
                  <span className="bg-white/10 text-white/90 text-[10px] uppercase tracking-widest px-3 py-1 rounded-full border border-white/20">
                    {activeTalent.category}
                  </span>
                </div>
                <p className="font-inter text-xs sm:text-sm uppercase tracking-wider text-white/70">
                  {activeTalent.role} &bull; {activeTalent.location}
                </p>
                <p className="font-arsenica italic text-lg text-white/90">
                  &ldquo;{activeTalent.quote}&rdquo;
                </p>
              </div>
            </div>

            {/* Bio & Details */}
            <div className="space-y-4">
              <h4 className="text-xs uppercase tracking-[0.25em] font-medium text-white/60 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Curator Note &amp; Biography
              </h4>
              <p className="font-inter text-sm leading-relaxed text-white/80">
                {activeTalent.bio}
              </p>
            </div>

            {/* Selected Works Gallery Grid */}
            <div className="space-y-4 pt-4 border-t border-white/15">
              <h4 className="text-xs uppercase tracking-[0.25em] font-medium text-white/60">
                Archived Exhibition Works ({activeTalent.recentWorks.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {activeTalent.recentWorks.map((imgUrl, i) => (
                  <div key={i} className="relative h-44 rounded-xl overflow-hidden group">
                    <img
                      src={imgUrl}
                      alt={`Work ${i + 1} by ${activeTalent.name}`}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <span className="text-[10px] font-inter uppercase tracking-widest text-white border border-white/40 px-3 py-1 rounded-full bg-black/40 backdrop-blur-sm">
                        View Piece
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Inquiry Action */}
            <div className="pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-white/60 font-inter">
                Interested in acquiring archived works or commissioning special exhibits?
              </p>
              <a
                href="#journal"
                onClick={() => setActiveTalent(null)}
                className="rounded-full liquid-glass px-8 py-3 text-xs uppercase tracking-[0.2em] font-inter text-white hover:bg-white hover:text-[#410C01] transition-all duration-300"
              >
                Inquire With Studio
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
