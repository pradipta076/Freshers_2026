import { useId } from 'react';
import { EVENT_CONFIG } from '../config/eventConfig';

interface UtkarshEmblemProps {
  size?: number;
  className?: string;
}

/**
 * Custom geometric UTKARSH crest representing celebration, brilliance, and new beginnings.
 * Uses unique SVG gradient IDs per instance to avoid DOM ID collisions across header/modals.
 */
export function UtkarshEmblem({ size = 28, className = '' }: UtkarshEmblemProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `utkarsh-crest-${uid}`;
  const ringId = `utkarsh-ring-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="38%" stopColor="#f5b942" />
          <stop offset="76%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={ringId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5b942" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.65" />
        </linearGradient>
      </defs>

      {/* Outer ceremonial crest frame */}
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill="#0d1026"
        stroke={`url(#${ringId})`}
        strokeWidth="1.6"
      />

      {/* Ascending 4-point brilliance star */}
      <path
        d="M20 6.5 L23.4 16.6 L33.5 20 L23.4 23.4 L20 33.5 L16.6 23.4 L6.5 20 L16.6 16.6 Z"
        fill={`url(#${gradId})`}
      />

      {/* Crisp cyan zenith spark */}
      <circle cx="20" cy="20" r="2.8" fill="#22d3ee" />
    </svg>
  );
}

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <UtkarshEmblem size={compact ? 24 : 28} />
      <span className="inline-flex items-baseline gap-1.5">
        <span
          className={`font-display font-bold tracking-[0.04em] gradient-utkarsh ${
            compact ? 'text-base' : 'text-lg sm:text-xl'
          }`}
        >
          {EVENT_CONFIG.brand.title}
        </span>
        <span
          className={`font-mono-tabular font-semibold tracking-tight text-[var(--accent-gold)] ${
            compact ? 'text-xs' : 'text-xs sm:text-sm'
          }`}
        >
          {EVENT_CONFIG.brand.year}
        </span>
      </span>
    </span>
  );
}
