import { Facebook, Twitter, Linkedin, BarChart3, Aperture } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black/60 via-black/30 to-transparent backdrop-blur-[2px] pointer-events-auto">
      <div className="flex items-center justify-between px-3 py-2.5 sm:px-10 sm:py-4">
        {/* Left Side */}
        <div className="flex items-center space-x-3 sm:space-x-5">
          <a
            href="https://facebook.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/80 hover:text-white transition-colors duration-200"
            aria-label="Facebook"
          >
            <Facebook className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
          <a
            href="https://twitter.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/80 hover:text-white transition-colors duration-200"
            aria-label="Twitter"
          >
            <Twitter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
          <a
            href="https://linkedin.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white/80 hover:text-white transition-colors duration-200"
            aria-label="LinkedIn"
          >
            <Linkedin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
          <a
            href="#privacy"
            className="hidden sm:inline-block text-[9px] sm:text-[10px] uppercase font-medium tracking-[0.15em] sm:tracking-[0.25em] text-white/80 hover:text-white transition-colors duration-200 ml-2"
          >
            Privacy Notice
          </a>
        </div>

        {/* Right Side */}
        <div className="flex items-center space-x-3 sm:space-x-5">
          <a
            href="#terms"
            className="hidden sm:inline-block text-[9px] sm:text-[10px] uppercase font-medium tracking-[0.15em] sm:tracking-[0.25em] text-white/80 hover:text-white transition-colors duration-200 mr-2"
          >
            Terms &amp; Policies
          </a>
          <a
            href="#analytics"
            className="text-white/80 hover:text-white transition-colors duration-200"
            aria-label="Analytics"
          >
            <BarChart3 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
          <a
            href="#lens"
            className="text-white/80 hover:text-white transition-colors duration-200"
            aria-label="Aperture lens"
          >
            <Aperture className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
        </div>
      </div>
    </footer>
  );
};
