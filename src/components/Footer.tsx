import { EVENT_CONFIG } from '../config/eventConfig';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 text-center">
        <p className="text-xs text-[var(--text-muted)]">
          &copy; {new Date().getFullYear()} {EVENT_CONFIG.brand.title} &middot;{' '}
          {EVENT_CONFIG.brand.eventContext}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
