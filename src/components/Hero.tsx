export const Hero = () => {
  return (
    <section className="relative h-screen w-full overflow-hidden flex flex-col items-center justify-start pt-20 sm:pt-28 md:pt-32">
      {/* Video Background */}
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none scale-105"
      >
        <source
          src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260611_130946_e6793cc7-6b6f-4035-9852-44290b781ae6.mp4"
          type="video/mp4"
        />
      </video>

      {/* Subtle Overlay gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/20 z-0 pointer-events-none" />

      {/* Hero Content */}
      <div className="relative z-10 text-center px-4 max-w-4xl mx-auto flex flex-col items-center justify-center space-y-4 sm:space-y-5">
        {/* Subtitle lines */}
        <div className="flex flex-col items-center space-y-1">
          <span
            className="hero-fade-up text-xs sm:text-sm font-medium uppercase tracking-[0.35em] text-white/90"
            style={{ animationDelay: '0.1s' }}
          >
            Echo Studioworks
          </span>
          <span
            className="hero-fade-up text-[10px] sm:text-xs font-light uppercase tracking-[0.4em] text-white/70"
            style={{ animationDelay: '0.1s' }}
          >
            Audio Exhibits
          </span>
        </div>

        {/* Main Heading */}
        <h1
          className="hero-fade-up leading-[1.02] drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)] flex flex-col items-center justify-center"
          style={{ animationDelay: '0.25s' }}
        >
          <span className="font-arsenica text-5xl sm:text-7xl md:text-8xl lg:text-[7rem] tracking-wide block">
            ECHO
          </span>
          <span className="font-inter font-semibold text-5xl sm:text-7xl md:text-8xl lg:text-[7rem] tracking-tight block -mt-1 sm:-mt-2">
            MUSIC ART
          </span>
        </h1>

        {/* Description */}
        <p
          className="hero-fade-up font-arsenica text-sm sm:text-lg md:text-xl max-w-xl text-white/95 leading-relaxed drop-shadow-[0_2px_12px_rgba(0,0,0,0.4)]"
          style={{ animationDelay: '0.4s' }}
        >
          A gallery honoring music as high art. Submit any song URL or track for your mood of the day to generate AI Art descriptions and play with synced lyrics.
        </p>

        {/* CTA Button */}
        <div
          className="hero-fade-up pt-2 sm:pt-4"
          style={{ animationDelay: '0.55s' }}
        >
          <a
            href="#library"
            className="liquid-glass rounded-full px-10 py-4 sm:px-12 sm:py-5 text-[10px] sm:text-xs uppercase tracking-[0.25em] font-inter text-white inline-block transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] active:scale-[0.98] cursor-pointer"
          >
            Explore Library
          </a>
        </div>
      </div>
    </section>
  );
};
