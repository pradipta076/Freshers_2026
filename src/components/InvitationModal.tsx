import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Calendar,
  Clock,
  GraduationCap,
  MapPin,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';
import { EVENT_CONFIG, UTKARSH_FACULTY_INVITATION_URL } from '../config/eventConfig';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { UtkarshEmblem } from './BrandMark';

type InvitationAudience = 'students' | 'faculty';

interface InvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Dual Official Invitation Modal inside "View Invitation":
 * 1) For Students — Interactive 3D Flip Invitation Card (preserving data-testid="invitation-poster-container")
 * 2) For Faculty  — Integrated interactive HTML invitation (Utkarsh Faculty Invitation) fitted cleanly to the modal stage box.
 */
export function InvitationModal({ isOpen, onClose }: InvitationModalProps) {
  const [audience, setAudience] = useState<InvitationAudience>('students');
  const [flipped, setFlipped] = useState(false);
  const [facultyFrameKey, setFacultyFrameKey] = useState(0);
  const reducedMotion = usePrefersReducedMotion();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    setAudience('students');
    setFlipped(false);
    setFacultyFrameKey((k) => k + 1);

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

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
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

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
        className={`relative z-10 w-full ${
          audience === 'faculty' ? 'max-w-3xl p-4 sm:p-6' : 'max-w-2xl p-4 sm:p-7'
        } max-h-[94vh] overflow-y-auto rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl transition-[max-width] duration-200`}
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

        {/* Audience Switcher: For Students | For Faculty */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Choose invitation edition"
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                setAudience((prev) => {
                  const next = prev === 'students' ? 'faculty' : 'students';
                  if (next === 'students') setFlipped(false);
                  return next;
                });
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
              onClick={() => {
                setAudience('students');
                setFlipped(false);
              }}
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

          {audience === 'faculty' && (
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

        {/* PANEL 1: STUDENT INVITATION (Existing 3D Flip Card) */}
        {audience === 'students' ? (
          <div
            id="panel-student-invitation"
            role="tabpanel"
            aria-labelledby="tab-student-invitation"
            data-testid="invitation-poster-container"
            className="mt-5"
            style={{ perspective: '1400px' }}
          >
            <div
              onClick={() => setFlipped((prev) => !prev)}
              role="button"
              tabIndex={0}
              aria-pressed={flipped}
              aria-label={
                flipped
                  ? 'Showing student invitation back details. Activate to flip to front cover.'
                  : 'Showing student invitation front cover. Activate to flip for event details.'
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlipped((prev) => !prev);
                }
              }}
              className="relative w-full min-h-[400px] sm:min-h-[450px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-2xl"
              style={{
                transformStyle: reducedMotion ? 'flat' : 'preserve-3d',
                transition: reducedMotion
                  ? 'opacity 220ms ease'
                  : 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
                transform: reducedMotion
                  ? undefined
                  : flipped
                    ? 'rotateY(180deg)'
                    : 'rotateY(0deg)',
              }}
            >
              {/* FRONT FACE */}
              <div
                aria-hidden={flipped}
                className={`absolute inset-0 overflow-hidden rounded-2xl border border-amber-300/35 bg-gradient-to-br from-[#120d2b] via-[#1c1545] to-[#0b2338] p-6 sm:p-10 text-white shadow-xl flex flex-col justify-between ${
                  reducedMotion && flipped ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-3 rounded-xl border border-amber-200/20"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-cyan-400/20 blur-3xl"
                />

                <div className="relative z-10 flex items-center justify-between gap-2 text-xs font-medium text-amber-200/90">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    <span>Student Invitation · Batch {EVENT_CONFIG.brand.welcomingBatch}</span>
                  </span>
                  <span className="font-mono-tabular text-white/70">STUDENT EDITION</span>
                </div>

                <div className="relative z-10 my-auto py-5 text-center space-y-3.5">
                  <div className="flex justify-center">
                    <UtkarshEmblem size={42} />
                  </div>
                  <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-violet-200/90">
                    {EVENT_CONFIG.brand.institution}
                  </p>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-4xl sm:text-6xl font-extrabold tracking-[0.06em] bg-gradient-to-r from-amber-100 via-amber-300 to-cyan-200 bg-clip-text text-transparent">
                      {EVENT_CONFIG.brand.title}
                    </h3>
                    <p className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.26em] text-amber-300">
                      {EVENT_CONFIG.brand.eventContext}
                    </p>
                  </div>
                  <p className="text-sm sm:text-base text-white/85 font-medium">
                    {EVENT_CONFIG.brand.programme}
                  </p>
                  <div className="mx-auto h-px w-28 bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />
                  <p className="text-xs sm:text-sm text-white/75">
                    Organised by{' '}
                    <span className="font-semibold text-white">
                      Batch {EVENT_CONFIG.brand.organisingBatch}
                    </span>
                    {' · '}Welcoming{' '}
                    <span className="font-semibold text-cyan-200">
                      Batch {EVENT_CONFIG.brand.welcomingBatch}
                    </span>
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-center">
                  <span className="inline-flex items-center gap-2 rounded-xl border border-amber-200/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">
                    <RotateCw className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                    <span>Click card to flip for schedule &amp; venue</span>
                  </span>
                </div>
              </div>

              {/* BACK FACE */}
              <div
                aria-hidden={!flipped}
                className={`absolute inset-0 overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface-alt)] p-6 sm:p-9 text-[var(--text-primary)] shadow-xl flex flex-col justify-between ${
                  reducedMotion && !flipped ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: reducedMotion ? undefined : 'rotateY(180deg)',
                }}
              >
                <div className="space-y-2 border-b border-[var(--border-subtle)] pb-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
                    {EVENT_CONFIG.brand.title} &middot; Celebration Highlights
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    Join Us for an Unforgettable Day
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    Live vocals, energetic dance performances, expressive acting acts, games, and
                    warm welcomes as we celebrate Batch {EVENT_CONFIG.brand.welcomingBatch} at{' '}
                    {EVENT_CONFIG.brand.title}.
                  </p>
                </div>

                <dl className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 py-4">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                      <Calendar className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>Date</span>
                    </dt>
                    <dd className="mt-1.5 font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                      {EVENT_CONFIG.details.date}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                      <span>Time</span>
                    </dt>
                    <dd className="mt-1.5 font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                      {EVENT_CONFIG.details.time}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                    <dt className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                      <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>Venue</span>
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
                      {EVENT_CONFIG.details.venueName}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                  <p className="text-xs text-[var(--text-muted)]">
                    Student invitation — switch to &ldquo;For Faculty&rdquo; above for the interactive faculty invitation.
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Flip to Front</span>
                  </span>
                </div>
              </div>
            </div>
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
