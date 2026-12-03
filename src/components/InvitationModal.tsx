import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Award,
  Download,
  GraduationCap,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EVENT_CONFIG,
  UTKARSH_FACULTY_INVITATION_URL,
  UTKARSH_STUDENT_INVITATION_URL,
} from '../config/eventConfig';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

type InvitationAudience = 'students' | 'faculty';

interface InvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface BurstSpark {
  id: number;
  xPct: number;
  yPct: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  color: string;
  shape: 'dot' | 'diamond' | 'bar';
}

const BOKEH_ORBS = [
  { left: '6%', top: '12%', size: 10, color: '#f5b942', bx: '10px', by: '-18px', dur: '6.2s', delay: '0s' },
  { left: '14%', top: '34%', size: 6, color: '#22d3ee', bx: '-8px', by: '-14px', dur: '7.4s', delay: '0.8s' },
  { left: '9%', top: '62%', size: 12, color: '#a78bfa', bx: '12px', by: '-20px', dur: '6.8s', delay: '1.4s' },
  { left: '17%', top: '82%', size: 7, color: '#fde68a', bx: '-6px', by: '-12px', dur: '5.9s', delay: '0.4s' },
  { left: '24%', top: '20%', size: 5, color: '#f472b6', bx: '8px', by: '-16px', dur: '7.8s', delay: '1.9s' },
  { left: '22%', top: '72%', size: 6, color: '#22d3ee', bx: '6px', by: '-15px', dur: '6.5s', delay: '2.2s' },
  { left: '78%', top: '16%', size: 8, color: '#fde68a', bx: '-10px', by: '-16px', dur: '6.9s', delay: '0.5s' },
  { left: '86%', top: '28%', size: 11, color: '#f5b942', bx: '-12px', by: '-20px', dur: '7.2s', delay: '1.1s' },
  { left: '82%', top: '52%', size: 6, color: '#22d3ee', bx: '8px', by: '-14px', dur: '6.1s', delay: '1.7s' },
  { left: '91%', top: '68%', size: 10, color: '#a78bfa', bx: '-9px', by: '-18px', dur: '7.6s', delay: '0.3s' },
  { left: '84%', top: '84%', size: 7, color: '#f472b6', bx: '7px', by: '-15px', dur: '6.4s', delay: '2.1s' },
  { left: '74%', top: '76%', size: 5, color: '#fde68a', bx: '-6px', by: '-12px', dur: '5.8s', delay: '1.3s' },
] as const;

const SPARK_COLORS = ['#fde68a', '#f5b942', '#22d3ee', '#a78bfa', '#f472b6', '#ffffff'] as const;

/**
 * Dual Official Invitation Modal inside "View Invitation":
 * 1) For Students — Official UTKARSH Student Invitation Card showcased on an animated
 *    festive stage with 3D pointer tilt, holographic foil shimmer, drifting bokeh,
 *    celebration sparkle bursts, and direct download.
 * 2) For Faculty  — Integrated interactive HTML invitation (Utkarsh Faculty Invitation)
 *    fitted cleanly to the modal stage box.
 */
export function InvitationModal({ isOpen, onClose }: InvitationModalProps) {
  const [audience, setAudience] = useState<InvitationAudience>('students');
  const [facultyFrameKey, setFacultyFrameKey] = useState(0);
  const [studentImageFailed, setStudentImageFailed] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [sparks, setSparks] = useState<BurstSpark[]>([]);
  const reducedMotion = usePrefersReducedMotion();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const sparkSeqRef = useRef(0);
  const sparkCleanupTimersRef = useRef<number[]>([]);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const triggerSparkBurst = useCallback(
    (xPct = 50, yPct = 48) => {
      if (reducedMotion) return;
      const batchId = ++sparkSeqRef.current;
      const count = 20;
      const nextBatch: BurstSpark[] = Array.from({ length: count }, (_, idx) => {
        const angle = (Math.PI * 2 * idx) / count + (Math.random() - 0.5) * 0.35;
        const dist = 54 + Math.random() * 115;
        const shapes: BurstSpark['shape'][] = ['dot', 'diamond', 'bar'];
        return {
          id: batchId * 100 + idx,
          xPct,
          yPct,
          dx: Math.round(Math.cos(angle) * dist),
          dy: Math.round(Math.sin(angle) * dist - 14),
          rot: Math.round((Math.random() - 0.5) * 420),
          size: 5 + Math.round(Math.random() * 5),
          color: SPARK_COLORS[idx % SPARK_COLORS.length],
          shape: shapes[idx % shapes.length],
        };
      });

      setSparks((prev) => [...prev.slice(-40), ...nextBatch]);
      const timer = window.setTimeout(() => {
        setSparks((prev) => prev.filter((item) => Math.floor(item.id / 100) !== batchId));
      }, 980);
      sparkCleanupTimersRef.current.push(timer);
    },
    [reducedMotion]
  );

  useEffect(() => {
    if (!isOpen) return;
    setAudience('students');
    setStudentImageFailed(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
    setFacultyFrameKey((k) => k + 1);

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const welcomeBurstTimer = window.setTimeout(() => {
      triggerSparkBurst(50, 44);
    }, 340);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.clearTimeout(welcomeBurstTimer);
      sparkCleanupTimersRef.current.forEach((id) => window.clearTimeout(id));
      sparkCleanupTimersRef.current = [];
      setSparks([]);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen, triggerSparkBurst]);

  if (!isOpen) return null;

  const handleCardPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    setTilt({
      rx: Number(((0.5 - ny) * 10).toFixed(2)),
      ry: Number(((nx - 0.5) * 12).toFixed(2)),
      gx: Math.round(nx * 100),
      gy: Math.round(ny * 100),
      active: true,
    });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const handleStageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const xPct = Math.max(12, Math.min(88, ((event.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(12, Math.min(88, ((event.clientY - rect.top) / rect.height) * 100));
    triggerSparkBurst(xPct, yPct);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="presentation"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="invitation-dialog-title"
        className="relative z-10 w-full max-w-3xl max-h-[94vh] overflow-y-auto rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3.5">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
              {EVENT_CONFIG.brand.eventContext} &middot; {EVENT_CONFIG.brand.programme}
            </p>
            <h2
              id="invitation-dialog-title"
              className="mt-1 font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]"
            >
              {EVENT_CONFIG.brand.title} Official Invitation
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close invitation"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Audience Switcher: For Students | For Faculty + Context Actions */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Choose invitation edition"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                setAudience((prev) => (prev === 'students' ? 'faculty' : 'students'));
              }
            }}
            className="inline-grid grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-1 w-full sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              id="tab-student-invitation"
              aria-selected={audience === 'students'}
              aria-controls="panel-student-invitation"
              onClick={() => setAudience('students')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                audience === 'students'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>For Students</span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-faculty-invitation"
              aria-selected={audience === 'faculty'}
              aria-controls="panel-faculty-invitation"
              onClick={() => setAudience('faculty')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                audience === 'faculty'
                  ? 'bg-[var(--accent-gold)] text-white dark:text-[#070812] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>For Faculty</span>
            </button>
          </div>

          {audience === 'students' ? (
            <div className="flex items-center gap-2">
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => triggerSparkBurst(50, 46)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--accent-gold)] cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>Celebrate</span>
                </button>
              )}
              <a
                href={UTKARSH_STUDENT_INVITATION_URL}
                download="UTKARSH-2026-Student-Invitation.jpeg"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--accent-cyan)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                <span>Download</span>
              </a>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFacultyFrameKey((prev) => prev + 1)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:border-[var(--accent-gold)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
              <span>Restart Card</span>
            </button>
          )}
        </div>

        {/* PANEL 1: STUDENT INVITATION — Decorated Animated Stage Showcase */}
        {audience === 'students' ? (
          <div
            id="panel-student-invitation"
            role="tabpanel"
            aria-labelledby="tab-student-invitation"
            data-testid="invitation-poster-container"
            className="mt-4 space-y-2.5"
          >
            <div
              onClick={handleStageClick}
              className="relative flex h-[min(680px,72vh)] min-h-[480px] w-full items-center justify-center overflow-hidden rounded-2xl border border-amber-300/30 bg-gradient-to-br from-[#09061b] via-[#130c34] to-[#081a34] p-5 sm:p-7 shadow-inner cursor-pointer select-none"
            >
              {/* Soft celebratory stage aura glows */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full blur-3xl opacity-55"
                style={{
                  background: 'radial-gradient(circle, rgba(245,185,66,0.45), transparent 70%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-20 h-80 w-80 rounded-full blur-3xl opacity-55"
                style={{
                  background: 'radial-gradient(circle, rgba(34,211,238,0.38), rgba(139,92,246,0.28) 50%, transparent 74%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-35"
                style={{
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(167,139,250,0.32), transparent 62%)',
                }}
              />

              {/* Gently swaying stage spotlight beams */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                <span
                  className="animate-student-beam absolute -top-10 left-[6%] h-[78%] w-[30%] origin-top"
                  style={
                    {
                      background:
                        'linear-gradient(180deg, rgba(245,185,66,0.38), transparent 82%)',
                      clipPath: 'polygon(44% 0, 56% 0, 100% 100%, 0 100%)',
                      '--br1': '-16deg',
                      '--br2': '10deg',
                      '--bmdur': '7.4s',
                    } as CSSProperties
                  }
                />
                <span
                  className="animate-student-beam absolute -top-10 right-[6%] h-[78%] w-[30%] origin-top"
                  style={
                    {
                      background:
                        'linear-gradient(180deg, rgba(34,211,238,0.35), transparent 82%)',
                      clipPath: 'polygon(44% 0, 56% 0, 100% 100%, 0 100%)',
                      '--br1': '16deg',
                      '--br2': '-10deg',
                      '--bmdur': '8.2s',
                    } as CSSProperties
                  }
                />
              </div>

              {/* Floating golden, cyan & violet ambient bokeh particles framing the card */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                {BOKEH_ORBS.map((orb, index) => (
                  <span
                    key={index}
                    className="animate-student-bokeh absolute rounded-full"
                    style={
                      {
                        left: orb.left,
                        top: orb.top,
                        width: `${orb.size}px`,
                        height: `${orb.size}px`,
                        backgroundColor: orb.color,
                        boxShadow: `0 0 ${orb.size * 2}px ${orb.color}`,
                        animationDelay: orb.delay,
                        '--bx': orb.bx,
                        '--by': orb.by,
                        '--bdur': orb.dur,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>

              {/* Subtle inner ornamental stage frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-xl border border-amber-200/15"
              />

              {/* Centered Interactive 3D Poster Wrapper */}
              <div
                className="animate-student-reveal relative z-10 flex h-full max-h-full items-center justify-center"
                style={{ perspective: '1200px' }}
              >
                <div
                  onPointerMove={handleCardPointerMove}
                  onPointerLeave={handleCardPointerLeave}
                  role="button"
                  tabIndex={0}
                  aria-label="UTKARSH 2026 Student Invitation Card. Press Enter or click to trigger a celebratory sparkle burst."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      triggerSparkBurst(50, 46);
                    }
                  }}
                  className={`relative h-full max-h-full aspect-[2/3] max-w-full rounded-2xl p-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    !tilt.active && !reducedMotion ? 'animate-student-float' : ''
                  }`}
                  style={{
                    transform: reducedMotion
                      ? undefined
                      : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.active ? 1.02 : 1})`,
                    transition: tilt.active
                      ? 'transform 120ms ease-out'
                      : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
                    background:
                      'linear-gradient(135deg, rgba(253,230,138,0.85) 0%, rgba(167,139,250,0.65) 48%, rgba(34,211,238,0.8) 100%)',
                    boxShadow:
                      '0 24px 55px -16px rgba(0,0,0,0.85), 0 0 36px -8px rgba(245,185,66,0.32)',
                  }}
                >
                  {/* Delicate Warm Gold corner brackets */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -left-2 h-5 w-5 rounded-tl-lg border-t-2 border-l-2 border-amber-300/90"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-2 -right-2 h-5 w-5 rounded-tr-lg border-t-2 border-r-2 border-amber-300/90"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -left-2 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-cyan-300/90"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-2 -right-2 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-cyan-300/90"
                  />

                  <div className="relative h-full w-full overflow-hidden rounded-[13px] bg-[#0a0820]">
                    {!studentImageFailed ? (
                      <img
                        src={UTKARSH_STUDENT_INVITATION_URL}
                        alt="UTKARSH Freshers' Party 2026 Official Student Invitation — 4 December, 10:00 AM Onwards, Venue updated from Room 107 to Seminar Hall (106), RIE College, Dress Code Ethnic, Organised by M.A. Education Technology Batch 2025-27"
                        referrerPolicy="no-referrer"
                        onError={() => setStudentImageFailed(true)}
                        className="block h-full w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-300">
                          {EVENT_CONFIG.brand.institution}
                        </p>
                        <h3 className="font-display text-4xl font-extrabold tracking-wider bg-gradient-to-r from-amber-200 via-amber-300 to-cyan-200 bg-clip-text text-transparent">
                          {EVENT_CONFIG.brand.title}
                        </h3>
                        <p className="text-sm font-semibold text-white/90">
                          {EVENT_CONFIG.brand.eventContext}
                        </p>
                        <p className="text-xs text-white/75">
                          {EVENT_CONFIG.details.date} &middot; {EVENT_CONFIG.details.time} &middot;{' '}
                          {EVENT_CONFIG.details.venueName}
                        </p>
                      </div>
                    )}

                    {/* Periodic holographic gold-and-cyan light sheen sweep */}
                    <div
                      aria-hidden="true"
                      className="animate-student-sheen pointer-events-none absolute inset-y-0 left-0 w-2/3"
                      style={{
                        background:
                          'linear-gradient(105deg, transparent 0%, rgba(253,230,138,0.12) 38%, rgba(255,255,255,0.34) 50%, rgba(34,211,238,0.16) 64%, transparent 100%)',
                      }}
                    />

                    {/* Interactive pointer-tracking soft specular spotlight */}
                    {tilt.active && !reducedMotion && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 transition-opacity duration-150"
                        style={{
                          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22) 0%, rgba(253,230,138,0.08) 28%, transparent 62%)`,
                        }}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Celebration Sparkle Burst Layer */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                {sparks.map((spark) => (
                  <span
                    key={spark.id}
                    className="animate-student-spark absolute"
                    style={
                      {
                        left: `${spark.xPct}%`,
                        top: `${spark.yPct}%`,
                        width: spark.shape === 'bar' ? `${spark.size + 4}px` : `${spark.size}px`,
                        height: spark.shape === 'bar' ? `${Math.max(3, spark.size - 3)}px` : `${spark.size}px`,
                        backgroundColor: spark.color,
                        borderRadius: spark.shape === 'dot' ? '9999px' : '2px',
                        boxShadow: `0 0 10px ${spark.color}`,
                        '--sx': `${spark.dx}px`,
                        '--sy': `${spark.dy}px`,
                        '--srot': `${spark.rot}deg`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            </div>

            <div
              role="note"
              className="rounded-xl border border-[var(--accent-gold)]/45 bg-[var(--accent-gold-soft)] px-4 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]"
            >
              <span aria-hidden="true" className="mr-1.5 font-bold text-[var(--accent-gold)]">
                &#9733;
              </span>
              <strong className="font-semibold text-[var(--text-primary)]">*Venue Update:</strong>{' '}
              Updated from{' '}
              <span className="line-through text-[var(--text-muted)]">
                {EVENT_CONFIG.details.previousVenueName}
              </span>{' '}
              to{' '}
              <strong className="font-semibold text-[var(--text-primary)]">
                {EVENT_CONFIG.details.venueName}
              </strong>{' '}
              (Final Venue). Please follow{' '}
              <strong className="font-semibold text-[var(--text-primary)]">
                {EVENT_CONFIG.details.venueName}
              </strong>{' '}
              for the event.
            </div>

            <p className="text-center text-xs text-[var(--text-muted)]">
              Move over the invitation for a 3D shimmer effect, or click anywhere on the card to celebrate.
            </p>
          </div>
        ) : (
          /* PANEL 2: FACULTY INTERACTIVE HTML INVITATION */
          <div
            id="panel-faculty-invitation"
            role="tabpanel"
            aria-labelledby="tab-faculty-invitation"
            className="mt-4 space-y-2.5"
          >
            <div className="relative w-full h-[min(680px,72vh)] min-h-[500px] overflow-hidden rounded-2xl border border-[var(--accent-gold)]/40 bg-[#1a0d4a] shadow-inner">
              <iframe
                key={facultyFrameKey}
                src={UTKARSH_FACULTY_INVITATION_URL}
                title="UTKARSH — Interactive Faculty Invitation"
                allow="autoplay"
                className="block h-full w-full border-0"
              />
            </div>
            <p className="text-center text-xs text-[var(--text-muted)]">
              Tap the seal inside the card to open the interactive faculty invitation. Use the music icon inside the card to mute or unmute audio.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
