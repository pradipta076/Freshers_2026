import { useEffect, useRef, useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { EVENT_CONFIG } from '../config/eventConfig';
import { useViewportReveal } from '../hooks/useViewportReveal';
import { SecretRevealModal } from './SecretRevealModal';

const SUSPENSE_DURATION_MS = 420;

const FLOATING_PARTICLES = [
  { id: 'p1', left: '18%', top: '24%', size: 'h-1.5 w-1.5', delay: '0ms', px: '5px', mobileVisible: true },
  { id: 'p2', left: '80%', top: '28%', size: 'h-2 w-2', delay: '700ms', px: '-6px', mobileVisible: true },
  { id: 'p3', left: '24%', top: '76%', size: 'h-1.5 w-1.5', delay: '1400ms', px: '6px', mobileVisible: true },
  { id: 'p4', left: '76%', top: '72%', size: 'h-1.5 w-1.5', delay: '1900ms', px: '-4px', mobileVisible: false },
  { id: 'p5', left: '50%', top: '14%', size: 'h-1.5 w-1.5', delay: '1100ms', px: '3px', mobileVisible: false },
  { id: 'p6', left: '86%', top: '52%', size: 'h-1 w-1', delay: '450ms', px: '-5px', mobileVisible: false },
] as const;

/**
 * THE SECRET REVEAL — Activities Page Mystery Showcase Card
 * Lightweight CSS 3D permanently sealed box + SVG energy ring + subtle desktop hover tilt
 * + single semantic interactive control triggering a brief suspense pulse and teaser modal.
 */
export function SecretRevealCard() {
  const { ref, visible, reducedMotion } = useViewportReveal<HTMLElement>(0.12);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [isHovering, setIsHovering] = useState(false);
  const [suspenseActive, setSuspenseActive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const suspenseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (suspenseTimerRef.current !== null) {
        window.clearTimeout(suspenseTimerRef.current);
      }
    };
  }, []);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 5).toFixed(2)), ry: Number((x * 6).toFixed(2)) });
  };

  const handlePointerEnter = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    setIsHovering(true);
  };

  const handlePointerLeave = () => {
    setIsHovering(false);
    setTilt({ rx: 0, ry: 0 });
  };

  const handleActivateSecret = () => {
    if (suspenseTimerRef.current !== null) {
      window.clearTimeout(suspenseTimerRef.current);
      suspenseTimerRef.current = null;
    }

    if (reducedMotion) {
      setModalOpen(true);
      return;
    }

    setSuspenseActive(true);
    suspenseTimerRef.current = window.setTimeout(() => {
      setSuspenseActive(false);
      setModalOpen(true);
      suspenseTimerRef.current = null;
    }, SUSPENSE_DURATION_MS);
  };

  const teaser = EVENT_CONFIG.secretReveal;
  const ambientActive = !reducedMotion;

  return (
    <>
      <article
        ref={ref}
        aria-labelledby="secret-reveal-heading"
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`surface-card relative overflow-hidden rounded-3xl border-[var(--border-strong)] transition-all duration-700 ease-out ${
          visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-[0.985]'
        }`}
        style={reducedMotion ? { transition: 'none' } : undefined}
      >
        {/* Top subtle warm-gold & violet accent hairline */}
        <div aria-hidden="true" className="h-1 w-full utkarsh-accent-rule opacity-90" />

        <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
          {/* Visual Chamber: Lightweight CSS 3D Sealed Mystery Box (alternates right after Acting) */}
          <div className="relative lg:col-span-5 lg:order-2 overflow-hidden bg-gradient-to-br from-[#090818] via-[#151034] to-[#081c2e]">
            <div
              className="relative flex h-full min-h-[300px] sm:min-h-[350px] w-full flex-col items-center justify-center overflow-hidden p-8"
              style={{
                transform: reducedMotion
                  ? undefined
                  : `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Periodic violet-cyan ambient glow behind sealed box */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute h-64 w-64 rounded-full blur-3xl transition-opacity duration-300 ${
                  ambientActive ? 'animate-mystery-aura' : ''
                }`}
                style={{
                  opacity: isHovering || suspenseActive ? 1 : 0.72,
                  background:
                    'radial-gradient(circle, rgba(245,185,66,0.34) 0%, rgba(139,92,246,0.42) 45%, rgba(34,211,238,0.26) 72%, transparent 86%)',
                }}
              />

              {/* Rotating luminous SVG energy ring */}
              <svg
                aria-hidden="true"
                viewBox="0 0 240 240"
                className={`pointer-events-none absolute h-56 w-56 sm:h-64 sm:w-64 transition-transform duration-300 ${
                  ambientActive ? 'animate-orbit-slow' : ''
                }`}
                style={{
                  opacity: isHovering || suspenseActive ? 0.95 : 0.65,
                }}
                fill="none"
              >
                <defs>
                  <linearGradient id="secret-ring-grad" x1="16" y1="16" x2="224" y2="224" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#fde68a" />
                    <stop offset="45%" stopColor="#f5b942" />
                    <stop offset="78%" stopColor="#8b5cf6" />
                    <stop offset="100%" stopColor="#22d3ee" />
                  </linearGradient>
                </defs>
                <circle
                  cx="120"
                  cy="120"
                  r="104"
                  stroke="url(#secret-ring-grad)"
                  strokeWidth="1.4"
                  strokeDasharray="10 8"
                  strokeOpacity="0.7"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="86"
                  stroke="#f5b942"
                  strokeWidth="1"
                  strokeOpacity="0.32"
                />
              </svg>

              {/* Floating golden ambient particles (reduced count on mobile) */}
              {FLOATING_PARTICLES.map((particle) => (
                <span
                  key={particle.id}
                  aria-hidden="true"
                  className={`pointer-events-none absolute rounded-full bg-amber-300 shadow-[0_0_10px_rgba(245,185,66,0.9)] ${
                    particle.size
                  } ${particle.mobileVisible ? 'block' : 'hidden sm:block'} ${
                    ambientActive ? 'animate-mystery-particle' : 'opacity-60'
                  }`}
                  style={
                    {
                      left: particle.left,
                      top: particle.top,
                      animationDelay: particle.delay,
                      '--px': particle.px,
                    } as React.CSSProperties
                  }
                />
              ))}

              {/* Subtle golden light rays escaping the closed seams */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute h-40 w-40 rounded-full ${
                  ambientActive ? 'animate-mystery-seam' : 'opacity-45'
                }`}
                style={{
                  background:
                    'conic-gradient(from 15deg, transparent 0deg, rgba(253,230,138,0.34) 24deg, transparent 54deg, transparent 105deg, rgba(34,211,238,0.22) 132deg, transparent 168deg, transparent 210deg, rgba(245,185,66,0.36) 240deg, transparent 275deg, transparent 318deg, rgba(167,139,250,0.26) 340deg, transparent 360deg)',
                  filter: 'blur(8px)',
                }}
              />

              {/* Permanently Sealed CSS 3D Cube */}
              <div
                aria-hidden="true"
                className="mystery-box-scene relative z-10 flex items-center justify-center py-6 transition-transform duration-300"
                style={{
                  transform:
                    !reducedMotion && isHovering ? 'translate3d(0, -6px, 0) scale(1.05)' : undefined,
                }}
              >
                <div
                  className={`mystery-cube-rig ${
                    suspenseActive
                      ? 'animate-mystery-suspense'
                      : ambientActive
                        ? 'animate-mystery-float'
                        : ''
                  }`}
                  style={
                    reducedMotion
                      ? { transform: 'rotateX(-14deg) rotateY(-22deg)' }
                      : undefined
                  }
                >
                  {/* Front Sealed Face — Glowing Geometric Crest & Question Mark */}
                  <div className="mystery-cube-face mystery-face-front border border-amber-300/65 bg-gradient-to-br from-[#1d1747] via-[#120e2e] to-[#0b182c] shadow-[inset_0_0_24px_rgba(245,185,66,0.24)] flex items-center justify-center">
                    <div className="pointer-events-none absolute inset-2 rounded-xl border border-amber-200/25" />
                    <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-amber-300/45 to-transparent" />
                    <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-amber-300/45 to-transparent" />
                    <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl border border-amber-300/55 bg-[#0c0a21]/90 shadow-[0_0_22px_rgba(245,185,66,0.35)]">
                      <span className="font-display text-3xl sm:text-4xl font-extrabold bg-gradient-to-b from-amber-100 via-amber-300 to-cyan-200 bg-clip-text text-transparent">
                        ?
                      </span>
                    </div>
                  </div>

                  {/* Back Sealed Face */}
                  <div className="mystery-cube-face mystery-face-back border border-violet-400/40 bg-gradient-to-br from-[#120e2e] to-[#090818]" />

                  {/* Right Sealed Face */}
                  <div className="mystery-cube-face mystery-face-right border border-amber-300/50 bg-gradient-to-b from-[#17123a] via-[#100d28] to-[#091829] shadow-[inset_0_0_18px_rgba(34,211,238,0.2)] flex items-center justify-center">
                    <div className="h-9 w-9 rotate-45 rounded-md border border-amber-300/40 bg-amber-300/10" />
                  </div>

                  {/* Left Sealed Face */}
                  <div className="mystery-cube-face mystery-face-left border border-violet-400/45 bg-gradient-to-b from-[#19133d] to-[#0a1324] flex items-center justify-center">
                    <div className="h-9 w-9 rotate-45 rounded-md border border-cyan-300/35 bg-cyan-300/10" />
                  </div>

                  {/* Top Sealed Lid (permanently closed) */}
                  <div className="mystery-cube-face mystery-face-top border border-amber-200/65 bg-gradient-to-br from-[#28205b] via-[#1a1440] to-[#0f233b] shadow-[inset_0_0_20px_rgba(253,230,138,0.28)] flex items-center justify-center">
                    <div className="h-7 w-7 rounded-full border border-amber-300/60 bg-amber-300/15" />
                  </div>

                  {/* Bottom Sealed Face */}
                  <div className="mystery-cube-face mystery-face-bottom border border-violet-500/30 bg-[#070812]" />
                </div>
              </div>

              {/* Grounded reflection glow below floating sealed cube */}
              <div
                aria-hidden="true"
                className="pointer-events-none mt-4 h-3 w-28 rounded-full blur-md"
                style={{
                  background:
                    'radial-gradient(circle, rgba(245,185,66,0.42) 0%, rgba(139,92,246,0.25) 60%, transparent 100%)',
                }}
              />

              {/* Subtle bottom corner indicator inside visual panel */}
              <div className="absolute inset-x-0 bottom-0 p-5 flex items-center justify-between text-white/80">
                <span className="font-mono-tabular text-[11px] tracking-[0.16em] text-amber-200/90">
                  04. MYSTERY REVEAL
                </span>
                <Lock className="h-4 w-4 text-amber-300" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Editorial Content Column */}
          <div className="lg:col-span-7 lg:order-1 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{teaser.badge}</span>
              </div>

              <h2
                id="secret-reveal-heading"
                className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]"
              >
                <span className="gradient-utkarsh">{teaser.heading}</span>
              </h2>

              <p className="text-base leading-relaxed text-[var(--text-secondary)] max-w-xl">
                {teaser.description}
              </p>

              <div className="border-y border-[var(--border-subtle)] py-4 space-y-1.5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {teaser.closingMessage}
                </p>
                <p className="font-mono-tabular text-xs font-medium tracking-[0.18em] text-[var(--accent-cyan)]">
                  {teaser.whisperText}
                </p>
              </div>
            </div>

            {/* Single Semantic Interactive Control (zero nested buttons) */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-[var(--text-muted)]">
                Locked &middot; Official reveal approaching
              </span>

              <button
                type="button"
                onClick={handleActivateSecret}
                disabled={suspenseActive}
                aria-label={`${teaser.ctaLabel} — discover the UTKARSH mystery teaser`}
                className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold tracking-wide text-[var(--accent-on-primary)] whitespace-nowrap shrink-0 transition-transform duration-200 hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 disabled:opacity-80 cursor-pointer"
              >
                <Lock
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:-rotate-12"
                  aria-hidden="true"
                />
                <span>{teaser.ctaLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      <SecretRevealModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
