import { useState } from 'react';
import { Camera, ExternalLink, Film, Info, Play, Sparkles, X } from 'lucide-react';
import { EVENT_CONFIG } from '../config/eventConfig';
import { useViewportReveal } from '../hooks/useViewportReveal';
import { isValidGoogleDriveFolderUrl } from '../utils/memoriesLink';

/**
 * UTKARSH MEMORIES — Dedicated Homepage Section
 * Directs visitors to the organising team's shared Google Drive media folder once configured,
 * and shows an accessible inline coming-soon notice while a placeholder URL is active.
 */
export function MemoriesSection() {
  const { ref, visible, reducedMotion } = useViewportReveal<HTMLElement>(0.14);
  const [showComingSoon, setShowComingSoon] = useState(false);

  const memories = EVENT_CONFIG.memories;
  const hasLiveDriveUrl = isValidGoogleDriveFolderUrl(memories.driveUrl);

  return (
    <section
      ref={ref}
      id="utkarsh-memories"
      aria-labelledby="utkarsh-memories-heading"
      className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"
    >
      <div
        className={`surface-card relative overflow-hidden rounded-3xl p-6 sm:p-10 lg:p-12 transition-all duration-700 ease-out ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
        }`}
        style={reducedMotion ? { transition: 'none' } : undefined}
      >
        {/* Subtle dual-theme atmospheric aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full blur-3xl opacity-70"
          style={{
            background:
              'radial-gradient(circle, var(--glow-gold) 0%, var(--glow-violet) 52%, transparent 78%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-24 h-64 w-64 rounded-full blur-3xl opacity-55"
          style={{
            background:
              'radial-gradient(circle, var(--glow-cyan) 0%, var(--glow-violet) 54%, transparent 78%)',
          }}
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Column */}
          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-8 rounded-full utkarsh-accent-rule shrink-0"
                />
                <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
                  {memories.heading}
                </p>
              </div>

              <h2
                id="utkarsh-memories-heading"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] leading-tight"
              >
                {memories.supportingHeading}
              </h2>
            </div>

            <p className="text-base leading-relaxed text-[var(--text-secondary)] max-w-xl">
              {memories.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              {hasLiveDriveUrl ? (
                <a
                  href={memories.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${memories.ctaLabel} — opens Google Drive gallery in a new tab`}
                  className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold tracking-wide text-[var(--accent-on-primary)] whitespace-nowrap shrink-0 transition-transform duration-200 hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[var(--accent-cyan)]"
                >
                  <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{memories.ctaLabel}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 shrink-0 opacity-85 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              ) : (
                <button
                  type="button"
                  aria-expanded={showComingSoon}
                  aria-controls="utkarsh-memories-coming-soon"
                  onClick={() => setShowComingSoon((prev) => !prev)}
                  className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold tracking-wide text-[var(--accent-on-primary)] whitespace-nowrap shrink-0 transition-transform duration-200 hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 cursor-pointer"
                >
                  <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{memories.ctaLabel}</span>
                </button>
              )}

              <span className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                <Film className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                <span>Photos &amp; Videos &middot; Shared Drive Archive</span>
              </span>
            </div>

            {/* Accessible inline coming-soon notice shown only while placeholder URL is active */}
            {!hasLiveDriveUrl && showComingSoon && (
              <div
                id="utkarsh-memories-coming-soon"
                role="status"
                aria-live="polite"
                className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-4 sm:p-5 text-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {memories.comingSoonTitle}
                      </p>
                      <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                        {memories.comingSoonMessage}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowComingSoon(false)}
                    aria-label="Dismiss memories notice"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Abstract Photographic & Video-Inspired Visual Column (Zero fake event imagery) */}
          <div className="lg:col-span-6">
            <div
              aria-hidden="true"
              className="relative mx-auto flex min-h-[280px] sm:min-h-[320px] w-full max-w-lg items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#141133] via-[#18163b] to-[#0b2235] p-6 text-white shadow-inner"
            >
              {/* Soft internal studio spotlights */}
              <div
                className="pointer-events-none absolute -top-16 -left-16 h-52 w-52 rounded-full blur-3xl opacity-55"
                style={{ background: 'radial-gradient(circle, rgba(245,185,66,0.45), transparent 70%)' }}
              />
              <div
                className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-56 rounded-full blur-3xl opacity-50"
                style={{ background: 'radial-gradient(circle, rgba(34,211,238,0.4), transparent 70%)' }}
              />

              {/* Subtle left & right cinema film-strip perforation rails */}
              <div className="pointer-events-none absolute inset-y-4 left-3 flex flex-col justify-between opacity-30">
                {Array.from({ length: 7 }).map((_, i) => (
                  <span key={`l-${i}`} className="block h-3 w-2 rounded-[2px] border border-amber-200/70" />
                ))}
              </div>
              <div className="pointer-events-none absolute inset-y-4 right-3 flex flex-col justify-between opacity-30">
                {Array.from({ length: 7 }).map((_, i) => (
                  <span key={`r-${i}`} className="block h-3 w-2 rounded-[2px] border border-cyan-200/70" />
                ))}
              </div>

              {/* Layered abstract gallery frames */}
              <div className="relative flex items-center justify-center w-full max-w-[340px] h-[230px]">
                {/* Back left tilted photo frame */}
                <div className="absolute left-2 top-5 h-36 w-44 -rotate-6 rounded-2xl border border-white/15 bg-gradient-to-br from-violet-500/25 via-indigo-900/60 to-slate-950/70 p-3 backdrop-blur-sm shadow-lg">
                  <div className="h-full w-full rounded-xl border border-white/10 bg-gradient-to-tr from-violet-500/20 via-transparent to-amber-300/20 flex flex-col justify-between p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-tabular text-white/60">
                      <span>STILLS</span>
                      <Sparkles className="h-3 w-3 text-amber-300/80" />
                    </div>
                    <svg viewBox="0 0 120 42" className="w-full h-9 opacity-75" fill="none">
                      <path
                        d="M4 34 L34 14 L56 26 L84 8 L116 34 Z"
                        fill="url(#mem-wave-a)"
                        fillOpacity="0.45"
                      />
                      <circle cx="96" cy="11" r="5" fill="#fde68a" fillOpacity="0.7" />
                      <defs>
                        <linearGradient id="mem-wave-a" x1="0" y1="0" x2="120" y2="42" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a78bfa" />
                          <stop offset="1" stopColor="#22d3ee" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </div>

                {/* Back right tilted video reel frame */}
                <div className="absolute right-2 bottom-4 h-36 w-44 rotate-6 rounded-2xl border border-cyan-300/25 bg-gradient-to-br from-cyan-500/20 via-slate-900/70 to-indigo-950/80 p-3 backdrop-blur-sm shadow-lg">
                  <div className="h-full w-full rounded-xl border border-white/10 bg-gradient-to-bl from-cyan-400/15 via-transparent to-violet-500/20 flex flex-col justify-between p-2.5">
                    <div className="flex items-center justify-between text-[10px] font-mono-tabular text-cyan-200/80">
                      <span>REELS</span>
                      <span>HD</span>
                    </div>
                    <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/45 bg-amber-300/15 text-amber-200">
                      <Play className="h-4 w-4 translate-x-0.5" />
                    </div>
                    <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
                      <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-amber-300 to-cyan-300" />
                    </div>
                  </div>
                </div>

                {/* Front centered geometric aperture medallion */}
                <div className="relative z-10 flex h-32 w-32 flex-col items-center justify-center rounded-2xl border border-amber-300/40 bg-[#11122b]/90 shadow-2xl backdrop-blur-md">
                  <svg viewBox="0 0 88 88" className="h-20 w-20" fill="none">
                    <circle
                      cx="44"
                      cy="44"
                      r="36"
                      stroke="url(#mem-ring)"
                      strokeWidth="1.75"
                      strokeDasharray="6 4"
                    />
                    <circle cx="44" cy="44" r="26" stroke="rgba(253,230,138,0.45)" strokeWidth="1.25" />
                    {/* Abstract 6-blade geometric shutter motif */}
                    <path
                      d="M44 21 L54 36 L44 33 Z M64 33 L56 49 L52 39 Z M64 55 L46 56 L53 48 Z M44 67 L34 52 L44 55 Z M24 55 L32 39 L36 49 Z M24 33 L42 32 L35 40 Z"
                      fill="url(#mem-ring)"
                      fillOpacity="0.82"
                    />
                    <circle cx="44" cy="44" r="6" fill="#22d3ee" />
                    <defs>
                      <linearGradient id="mem-ring" x1="8" y1="8" x2="80" y2="80" gradientUnits="userSpaceOnUse">
                        <stop stopColor="#fde68a" />
                        <stop offset="0.5" stopColor="#f5b942" />
                        <stop offset="1" stopColor="#8b5cf6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="mt-1 font-mono-tabular text-[10px] tracking-[0.2em] text-amber-200/90">
                    UTKARSH &apos;26
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
