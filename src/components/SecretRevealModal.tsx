import { useEffect, useRef } from 'react';
import { Lock, Sparkles, X } from 'lucide-react';
import { EVENT_CONFIG } from '../config/eventConfig';
import { UtkarshEmblem } from './BrandMark';

interface SecretRevealModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Accessible suspense teaser modal following the website's established modal pattern:
 * focus-trapped Tab navigation, Escape & backdrop dismissal, body-scroll lock cleanup,
 * and automatic focus restoration to the original trigger control.
 */
export function SecretRevealModal({ isOpen, onClose }: SecretRevealModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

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
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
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

  const modalCopy = EVENT_CONFIG.secretReveal.modal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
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
        aria-labelledby="secret-reveal-modal-title"
        className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
      >
        {/* Top warm-gold to violet-cyan accent bar */}
        <div aria-hidden="true" className="h-1.5 w-full utkarsh-accent-rule" />

        <div className="relative p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="inline-flex items-center gap-2.5">
              <UtkarshEmblem size={30} />
              <span className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
                {EVENT_CONFIG.secretReveal.badge}
              </span>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close secret reveal message"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#120e2c] via-[#19153f] to-[#0b2136] p-6 sm:p-7 text-center text-white space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-300/40 bg-amber-300/15 text-amber-200">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>

            <div className="space-y-1.5">
              <h2
                id="secret-reveal-modal-title"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-amber-100 via-amber-300 to-cyan-200 bg-clip-text text-transparent"
              >
                {modalCopy.heading}
              </h2>
              <p className="font-display text-base sm:text-lg font-semibold text-amber-200">
                {modalCopy.lead}
              </p>
            </div>

            <div className="mx-auto h-px w-20 bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />

            <div className="space-y-2.5 text-sm sm:text-base leading-relaxed text-white/85">
              <p>{modalCopy.bodyPrimary}</p>
              <p className="text-white/75">{modalCopy.bodySecondary}</p>
            </div>

            <p className="pt-2 inline-flex items-center justify-center gap-1.5 font-mono-tabular text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/90">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              <span>{modalCopy.footerWhisper}</span>
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] whitespace-nowrap transition-colors hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              Back to Activities
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
