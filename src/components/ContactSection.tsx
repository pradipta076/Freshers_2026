import { Mail, Phone, User } from 'lucide-react';
import { EVENT_CONFIG } from '../config/eventConfig';
import { FloatingSticker } from './PartyStickers';

export function ContactSection() {
  const contacts = EVENT_CONFIG.defaultContacts;

  return (
    <section
      id="contact-us"
      aria-labelledby="contact-us-heading"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <div className="space-y-1.5">
        <div className="inline-flex items-center gap-2.5">
          <h2
            id="contact-us-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
          >
            Contact Us
          </h2>
          <FloatingSticker emoji="👋" motion="wiggle" className="text-2xl sm:text-3xl" />
        </div>
        <p className="text-sm text-[var(--text-secondary)]">
          For any queries regarding {EVENT_CONFIG.brand.name}, feel free to reach out.
        </p>
      </div>

      <div className="space-y-4">
        {contacts.map((contact) => {
          const hasPhone = Boolean(contact.mobileNumber.trim());
          const hasEmail = Boolean(contact.email.trim());
          return (
            <article
              key={contact.id}
              className="surface-card rounded-2xl p-6 sm:p-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                  <User className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {contact.name}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Organiser · Batch {EVENT_CONFIG.brand.organisingBatch}
                  </p>
                </div>
              </div>

              {(hasPhone || hasEmail) && (
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6 text-sm text-[var(--text-secondary)]">
                  {hasPhone && (
                    <a
                      href={`tel:${contact.mobileNumber.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-4 py-2.5 font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)]"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-[var(--accent-cyan)]" aria-hidden="true" />
                      <span className="font-mono-tabular">{contact.mobileNumber}</span>
                    </a>
                  )}

                  {hasEmail && (
                    <a
                      href={`mailto:${contact.email}`}
                      className="inline-flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-4 py-2.5 font-medium text-[var(--text-primary)] break-all transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>{contact.email}</span>
                    </a>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
