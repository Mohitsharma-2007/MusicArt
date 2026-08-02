import GlassSurface from './GlassSurface';
import SpecularButton from './SpecularButton';

const linkClass =
  'text-[10px] sm:text-xs uppercase font-medium tracking-[0.15em] sm:tracking-[0.2em] text-white/85 hover:text-white transition-colors duration-200';

export const Navbar = () => {
  return (
    <header className="fixed top-4 sm:top-6 left-1/2 -translate-x-1/2 z-50 max-w-full px-2 flex items-center gap-3 sm:gap-4">
      {/*
        GlassSurface is given auto width/height so the pill sizes to the nav
        content instead of the component's default fixed 200x80 box. The
        fixed, shrink-to-fit <header> above stays horizontally centred via
        -translate-x-1/2, so the pill grows symmetrically around the midpoint.
        borderRadius 999 reads as a full pill at the ~50px nav height.
      */}
      <GlassSurface
        width="auto"
        height="auto"
        borderRadius={999}
        backgroundOpacity={0.06}
        saturation={1.1}
        blur={12}
        displace={0.6}
        distortionScale={-140}
        className="glass-surface--dark shadow-2xl"
      >
        {/*
          .glass-surface__content already contributes 0.5rem of padding on every
          side, so the nav's own padding is reduced by that much to land back on
          the original px-4/py-2.5 (sm:px-10/py-3) rhythm.
        */}
        <nav className="flex items-center justify-center gap-4 sm:gap-10 px-2 py-0.5 sm:px-8 sm:py-1">
          <a href="#library" className={linkClass}>
            Library
          </a>
          <a href="#submit" className={linkClass}>
            List
          </a>

          {/* Geometric Echo Music Logo */}
          <a
            href="#"
            className="flex items-center justify-center group focus:outline-none"
            aria-label="Echo Music Art Home"
          >
            <svg
              viewBox="0 0 256 256"
              className="h-5 w-5 sm:h-7 sm:w-7 fill-white transition-transform duration-300 group-hover:scale-110"
              aria-hidden="true"
            >
              <path d="M 64 128 L 64.5 128 L 32 95 L 0 64 L 0 0 L 64 0 L 128 64 L 128 64.5 L 161 32 L 192 0 L 256 0 L 256 64 L 192 128 L 128 128 L 128 192 L 96 223 L 63.5 256 L 0 256 L 0 192 Z M 256 192 L 224 223 L 191.5 256 L 128 256 L 128 192 L 192 128 L 256 128 Z" />
            </svg>
          </a>

          <a href="#player" className={linkClass}>
            Player
          </a>
          <a href="#story" className={linkClass}>
            Story
          </a>
        </nav>
      </GlassSurface>

      {/*
        Single primary CTA. Deliberately kept OUTSIDE the GlassSurface pill:
        .glass-surface sets overflow:hidden, which would clip the button's
        specular canvas (it overhangs the button by 20px so the rim glow can
        bleed past the edge). Hidden below `sm` to avoid crowding the pill on
        phones -- that also keeps the live WebGL context count at one.
      */}
      <SpecularButton
        size="sm"
        radius={999}
        tint="#ffffff"
        tintOpacity={0.04}
        blur={8}
        textColor="#f5f5f5"
        lineColor="#ffffff"
        baseColor="#7c2d12"
        shineSize={12}
        proximity={280}
        className="hidden sm:inline-flex"
        onClick={() => {
          document.getElementById('submit')?.scrollIntoView({ behavior: 'smooth' });
        }}
      >
        <span className="font-inter text-xs uppercase tracking-[0.2em]">Submit</span>
      </SpecularButton>
    </header>
  );
};
