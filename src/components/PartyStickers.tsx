import type { CSSProperties } from 'react';

interface SpiderCrawlerOrnamentProps {
  disabled?: boolean;
}

/**
 * Playful mini Spider-Man / web-crawler sticker that crawls smoothly
 * around the outer border of the Explore Activities button.
 * Purely decorative (pointer-events-none, aria-hidden) and respects reduced motion.
 */
export function SpiderCrawlerOrnament({ disabled = false }: SpiderCrawlerOrnamentProps) {
  return (
    <span
      aria-hidden="true"
      data-testid="spider-crawler-sticker"
      className={`pointer-events-none select-none absolute inset-0 z-20 overflow-visible`}
    >
      <span
        className={`absolute block h-6 w-6 ${
          disabled ? '-top-3 right-3' : 'animate-spider-crawl'
        }`}
        style={
          disabled
            ? undefined
            : ({
                offsetPath: 'inset(-2px round 12px)',
                offsetRotate: 'auto 90deg',
              } as CSSProperties)
        }
      >
        <svg
          viewBox="0 0 36 36"
          className="h-6 w-6 drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Tiny crawling limbs */}
          <path
            d="M11 16L4 12M11 20L3 20M12 24L6 29M25 16L32 12M25 20L33 20M24 24L30 29"
            stroke="#1d4ed8"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Blue torso */}
          <ellipse cx="18" cy="23.5" rx="6.2" ry="6.5" fill="#1d4ed8" />
          {/* Red chest V-panel */}
          <path d="M14.2 19.2H21.8L19.8 27.5H16.2L14.2 19.2Z" fill="#ef4444" />
          {/* Tiny black spider emblem on chest */}
          <circle cx="18" cy="23" r="1.4" fill="#0f172a" />
          {/* Iconic masked head */}
          <circle cx="18" cy="12.5" r="7.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
          {/* Subtle web lines across mask */}
          <path
            d="M18 5V20M10.8 12.5H25.2M12.6 7.4L23.4 17.6M23.4 7.4L12.6 17.6"
            stroke="#7f1d1d"
            strokeOpacity="0.45"
            strokeWidth="0.65"
          />
          {/* Expressive white Spider-Man eye lenses */}
          <path
            d="M12.5 11.4C13.6 10.1 15.8 10.6 16.5 12.7C15.1 13.7 13.1 13.4 12.5 11.4Z"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M23.5 11.4C22.4 10.1 20.2 10.6 19.5 12.7C20.9 13.7 22.9 13.4 23.5 11.4Z"
            fill="#ffffff"
            stroke="#0f172a"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </span>
  );
}

interface FloatingStickerProps {
  emoji: string;
  motion?: 'bob' | 'wiggle' | 'peek';
  className?: string;
  delayMs?: number;
}

/**
 * Playful animated emoji sticker accent for headings, buttons, and cards.
 * Kept modular so all sticker accents can be tweaked or removed effortlessly.
 */
export function FloatingSticker({
  emoji,
  motion = 'bob',
  className = '',
  delayMs = 0,
}: FloatingStickerProps) {
  const animClass =
    motion === 'wiggle'
      ? 'animate-sticker-wiggle'
      : motion === 'peek'
        ? 'animate-sticker-peek'
        : 'animate-sticker-bob';

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none select-none inline-flex items-center justify-center leading-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.28)] ${animClass} ${className}`}
      style={delayMs ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {emoji}
    </span>
  );
}
