import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { DEVELOPER } from '../../config/brand';

export default function Footer({ showHelp = true }) {
  return (
    <footer className="relative z-10 px-4 py-5 text-center text-[12px] text-ink-tertiary dark:text-zinc-500">
      <p className="flex flex-wrap items-center justify-center gap-x-1.5">
        Designed <span aria-hidden>&amp;</span> developed with
        <Heart size={12} className="text-red-500 fill-red-500" aria-label="love" />
        by <span className="font-semibold text-ink-secondary dark:text-zinc-300">{DEVELOPER.name}</span>
        {showHelp && (
          <>
            <span aria-hidden>·</span>
            <Link to="/support" className="text-brand font-medium hover:underline">
              Help &amp; Support
            </Link>
          </>
        )}
      </p>
    </footer>
  );
}