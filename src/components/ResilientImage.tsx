import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel: string;
  fallbackAccent?: 'violet' | 'cyan' | 'magenta';
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  fallbackAccent = 'violet',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  const fallbackGradient =
    fallbackAccent === 'cyan'
      ? 'from-[#0e2a38] via-[#131836] to-[#1e1b4b]'
      : fallbackAccent === 'magenta'
        ? 'from-[#281337] via-[#151531] to-[#0f172a]'
        : 'from-[#1e143c] via-[#13142e] to-[#0b132b]';

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${fallbackGradient} text-white/90 ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 30% 25%, rgba(167,139,250,0.45), transparent 55%), radial-gradient(circle at 75% 75%, rgba(34,211,238,0.35), transparent 55%)',
          }}
        />
        <span className="relative font-display text-sm font-semibold tracking-tight px-4 text-center">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
