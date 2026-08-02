import { useRef, useEffect, useState } from 'react';
import { useScrollReveal } from '../hooks/useScrollReveal';

export const QuoteBanner = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [offsetPx, setOffsetPx] = useState<number>(0);

  useScrollReveal(sectionRef);

  useEffect(() => {
    let animationFrameId: number;

    const updateParallax = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const vh = window.innerHeight;
      const totalHeight = vh + rect.height;
      const progress = 1 - rect.bottom / totalHeight;
      const clampedProgress = Math.max(0, Math.min(1, progress));
      setOffsetPx(clampedProgress * 80);
    };

    const onScroll = () => {
      animationFrameId = requestAnimationFrame(updateParallax);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    updateParallax();

    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <section
      id="journal"
      ref={sectionRef}
      className="relative h-screen w-full overflow-hidden bg-cover bg-center flex flex-col items-center lg:items-start justify-center lg:justify-start px-6 sm:px-16 lg:px-28 pt-0 lg:pt-[25vh]"
      style={{
        backgroundImage: `url('https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20260616_042421_41f4fa0b-770c-4545-a416-73a809366e49.png&w=1280&q=85')`,
      }}
    >
      {/* Background Dark Overlay */}
      <div className="absolute inset-0 bg-black/20 z-0 pointer-events-none" />

      {/* Quote Content */}
      <div className="relative z-10 max-w-xs sm:max-w-lg lg:max-w-2xl">
        <blockquote className="reveal-scale font-arsenica text-xl sm:text-3xl lg:text-5xl leading-snug lg:leading-tight text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.4)]">
          &ldquo;Art, resilience and vision{' '}
          <span className="font-light italic">are more important than ever.</span>&rdquo;
        </blockquote>
      </div>

      {/* Parallax Bottom Overlay */}
      <img
        src="https://res.cloudinary.com/dy5er7kv5/image/upload/q_auto/f_auto/v1781584854/bottom_bg_liw6lc.png"
        alt=""
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="absolute -bottom-16 left-0 w-full z-10 pointer-events-none transition-transform duration-75 ease-out"
        style={{ transform: `translateY(-${offsetPx}px)` }}
      />
    </section>
  );
};
