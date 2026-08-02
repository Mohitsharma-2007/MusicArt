import { useRef, useEffect, useState } from 'react';
import { useScrollReveal } from '../hooks/useScrollReveal';

const leftColumnItems = [
  {
    q: 'Welcome Maren. So how did Still Frame begin its journey?',
    a: 'Less than a year into launching the gallery, everything shut down. I had to close our doors, cancel every exhibit, and rethink it all. But I never stopped curating because I was so determined not to let the artists\' momentum die. We hit the ground running to build a digital space, and we\'ve been evolving since.',
    delay: '0.12s',
  },
  {
    q: 'How did you know where to begin?',
    a: 'I didn\'t wait until we had the perfect platform. I saw artists struggling, isolated, uninspired, overwhelmed, and set to the task of creating ways to share their work with the world as quickly as possible.',
    delay: '0.24s',
  },
  {
    q: 'So what was the first exhibit?',
    a: 'We were one of the first galleries to launch a virtual exhibition after the shutdown. I think our artists were really grateful for that, they saw how hard we worked to honor their craft, and they trusted us while we continued to refine the digital experience.',
    delay: '0.36s',
  },
];

const rightColumnItems = [
  {
    q: 'What was the initial reaction?',
    a: 'We had so many people writing and reaching out that the online exhibits and archived works saved them in isolation. The atmosphere was so intimate, and it was really powerful to have people connecting through art, even though we were all in our own rooms, in different cities.',
    delay: '0.48s',
  },
  {
    q: 'Where did you evolve from there?',
    a: 'The in-person pop-ups have been really special too, recently, now that enough people feel comfortable to gather. We had our first open-air exhibit in the courtyard last month, and I was basically in tears it was so beautiful.',
    delay: '0.60s',
  },
  {
    q: 'Do you find there\'s a new appreciation for art?',
    a: 'There\'s a feeling of urgency like -- this is our one life, our one chance, we don\'t have time to be indifferent anymore. We\'re gonna create like there\'s no tomorrow, we\'re gonna create for a better world, we\'re gonna create to reclaim our voice in this life, and we\'re gonna create because we deserve to feel beauty and wonder.',
    delay: '0.72s',
  },
];

export const QAndA = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [cloudTranslateY, setCloudTranslateY] = useState<number>(60);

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
      const offset = clampedProgress * 30;
      setCloudTranslateY(60 - offset);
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
      id="story"
      ref={sectionRef}
      className="relative bg-[#410C01] text-white px-4 pt-20 sm:px-12 md:px-20 lg:px-28 lg:pt-32 overflow-hidden"
      style={{ paddingBottom: '50vh' }}
    >
      {/* Title */}
      <div className="reveal flex items-baseline justify-center gap-1 mb-16 sm:mb-24">
        <span className="font-arsenica text-4xl sm:text-6xl lg:text-7xl tracking-wide">Q</span>
        <span className="font-arsenica italic text-xl sm:text-3xl lg:text-4xl text-white/80 px-1">&amp;</span>
        <span className="font-arsenica text-4xl sm:text-6xl lg:text-7xl tracking-wide">A</span>
      </div>

      {/* Two Column Q&A Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 lg:gap-20 max-w-6xl mx-auto relative z-10">
        {/* Left Column */}
        <div className="space-y-10 sm:space-y-14">
          {leftColumnItems.map((item, idx) => (
            <div
              key={idx}
              className="reveal space-y-3"
              style={{ animationDelay: item.delay }}
            >
              <h3 className="font-arsenica text-xs sm:text-sm lg:text-base uppercase tracking-wide text-white leading-snug">
                {item.q}
              </h3>
              <p className="font-inter text-[11px] sm:text-xs lg:text-sm leading-relaxed text-white/60">
                {item.a}
              </p>
            </div>
          ))}
        </div>

        {/* Right Column (offset md:mt-24) */}
        <div className="space-y-10 sm:space-y-14 md:mt-24">
          {rightColumnItems.map((item, idx) => (
            <div
              key={idx}
              className="reveal space-y-3"
              style={{ animationDelay: item.delay }}
            >
              <h3 className="font-arsenica text-xs sm:text-sm lg:text-base uppercase tracking-wide text-white leading-snug">
                {item.q}
              </h3>
              <p className="font-inter text-[11px] sm:text-xs lg:text-sm leading-relaxed text-white/60">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Parallax Cloud Overlay */}
      <img
        src="https://res.cloudinary.com/dy5er7kv5/image/upload/q_auto/f_auto/v1781584857/top-bg_j88wyu.png"
        alt=""
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
        className="absolute bottom-0 left-0 w-full z-10 pointer-events-none transition-transform duration-75 ease-out"
        style={{ transform: `translateY(${cloudTranslateY}%)` }}
      />
    </section>
  );
};
