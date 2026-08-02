import { useRef } from 'react';
import { useScrollReveal } from '../hooks/useScrollReveal';

export const Showcase = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  useScrollReveal(containerRef);

  return (
    <div id="gallery" className="relative -mt-12 sm:-mt-20 md:-mt-28 z-10">
      <section
        ref={containerRef}
        className="relative min-h-screen w-full overflow-hidden flex items-center justify-center pt-24 sm:pt-36 pb-32 px-4"
      >
        {/* Background Image */}
        <img
          src="https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260616_040223_98d314e9-b8b4-4218-bcbd-18ffc38032ac.png&w=1280&q=85"
          alt="Still Frame Exhibition Art"
          className="absolute inset-0 w-full h-full object-cover z-0"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />

        {/* Soft Darkening Overlay */}
        <div className="absolute inset-0 bg-black/25 z-0" />

        {/* Content */}
        <div className="relative z-10 text-center max-w-3xl mx-auto flex flex-col items-center justify-center space-y-6 sm:space-y-8">
          <h2 className="reveal font-arsenica text-4xl sm:text-6xl lg:text-7xl tracking-wide text-white drop-shadow-[0_2px_20px_rgba(0,0,0,0.3)]">
            Still Frame
          </h2>

          <div
            className="reveal font-arsenica text-xl sm:text-3xl lg:text-4xl tracking-wide text-white/90 leading-snug drop-shadow-[0_2px_16px_rgba(0,0,0,0.25)] space-y-1"
            style={{ animationDelay: '0.15s' }}
          >
            <p>gave the world beauty</p>
            <p>born from the silence</p>
            <p>of empty studios.</p>
          </div>

          <div className="reveal pt-4" style={{ animationDelay: '0.3s' }}>
            <a
              href="#talents"
              className="rounded-full border border-white/50 bg-transparent px-10 py-4 sm:px-12 sm:py-5 font-inter text-[10px] sm:text-xs uppercase tracking-[0.25em] text-white inline-block transition-all duration-300 hover:border-white hover:bg-white/10 hover:scale-[1.03] hover:shadow-[0_0_30px_rgba(255,255,255,0.1)] active:scale-[0.98]"
            >
              View Their Archive
            </a>
          </div>
        </div>

        {/* Bottom Gradient Overlay (transparent to #410C01) */}
        <div className="absolute bottom-0 left-0 right-0 h-48 w-full bg-gradient-to-b from-transparent to-[#410C01] z-10 pointer-events-none" />
      </section>

      {/* Floating Dove Image */}
      <img
        src="https://res.cloudinary.com/dy5er7kv5/image/upload/q_auto/f_auto/v1781584853/dove_xpaeub.png"
        alt=""
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="absolute right-4 sm:right-12 md:right-20 -bottom-12 sm:-bottom-16 md:-bottom-20 w-24 sm:w-40 md:w-52 lg:w-64 z-20 pointer-events-none drop-shadow-2xl"
      />
    </div>
  );
};
