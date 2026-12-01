import { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import {
  UTKARSH_BOYS_DRESS_CODE_URL,
  UTKARSH_GIRLS_DRESS_CODE_URL,
} from '../config/eventConfig';

export type DressCodeCategory = 'boys' | 'girls';

interface DressCodeModalProps {
  category: DressCodeCategory | null;
  onClose: () => void;
}

export function DressCodeModal({ category, onClose }: DressCodeModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!category) return;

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
  }, [category]);

  if (!category) return null;

  const isBoys = category === 'boys';
  const title = isBoys
    ? 'Dress Code Guidelines for Boys'
    : 'Dress Code Guidelines for Girls';
  const posterUrl = isBoys ? UTKARSH_BOYS_DRESS_CODE_URL : UTKARSH_GIRLS_DRESS_CODE_URL;
  const posterAlt = isBoys
    ? "UTKARSH Freshers' Party Dress Code for Boys — Mundu Set"
    : "UTKARSH Freshers' Party Dress Code for Girls — Smart Casual";
  const downloadFilename = isBoys
    ? 'UTKARSH_2026_Dress_Code_Boys.jpeg'
    : 'UTKARSH_2026_Dress_Code_Girls.jpeg';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="presentation">
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dress-code-dialog-title"
        className="relative z-10 w-full max-w-lg sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
          <h2
            id="dress-code-dialog-title"
            className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]"
          >
            {title}
          </h2>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={posterUrl}
              download={downloadFilename}
              aria-label={`Download ${title} poster`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span className="hidden sm:inline">Download</span>
            </a>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          data-testid={`dress-code-document-${category}`}
          className="mt-4 flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[#0b0718] p-2.5 sm:p-3.5"
        >
          <img
            src={posterUrl}
            alt={posterAlt}
            className="max-h-[74vh] w-auto max-w-full rounded-lg object-contain shadow-lg"
          />
        </div>
      </div>
    </div>
  );
}
