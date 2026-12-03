import {
  ArrowRight,
  FileText,
  MailOpen,
  Mic2,
  Theater,
  Waves,
} from 'lucide-react';
import { EVENT_CONFIG, type ActivityConfig } from '../config/eventConfig';
import { AmbientCanvas } from '../components/AmbientCanvas';
import { ContactSection } from '../components/ContactSection';
import { FeedbackSection } from '../components/FeedbackSection';
import { KineticWaveText } from '../components/KineticWaveText';
import { MemoriesSection } from '../components/MemoriesSection';
import { FloatingSticker, SpiderCrawlerOrnament } from '../components/PartyStickers';
import { ResilientImage } from '../components/ResilientImage';
import type { DressCodeCategory } from '../components/DressCodeModal';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { ThemeMode } from '../hooks/useTheme';

interface HomePageProps {
  theme: ThemeMode;
  ambientPaused?: boolean;
  onExploreActivities: () => void;
  onOpenInvitation: () => void;
  onOpenDressCode: (category: DressCodeCategory) => void;
  onRegisterActivity: (activity: ActivityConfig) => void;
}

export function HomePage({
  theme,
  ambientPaused = false,
  onExploreActivities,
  onOpenInvitation,
  onOpenDressCode,
  onRegisterActivity,
}: HomePageProps) {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div className="space-y-24 pb-8">
      {/* HERO SECTION — UTKARSH centerpiece with 2-column vibrant festival layout & starfield */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-[540px] w-[820px] -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, var(--glow-gold) 0%, var(--glow-violet) 42%, var(--glow-cyan) 68%, transparent 82%)',
          }}
        />

        <AmbientCanvas theme={theme} paused={ambientPaused} />

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20 lg:px-10 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Hero Editorial Column */}
            <div className="flex flex-col justify-center lg:col-span-6 space-y-6">
              <div className="space-y-2.5">
                <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-wide text-[var(--accent-primary)]">
                  <span>{EVENT_CONFIG.brand.welcomePrefix}</span>
                  <FloatingSticker emoji="🥳" motion="wiggle" className="text-base" />
                </p>

                <h1 className="font-display text-[clamp(3.25rem,6.4vw,5.35rem)] font-bold leading-[0.94] tracking-[0.03em]">
                  <span className="gradient-utkarsh">{EVENT_CONFIG.brand.title}</span>
                </h1>

                <div className="flex items-center gap-3 pt-1">
                  <span
                    aria-hidden="true"
                    className="h-[2px] w-10 sm:w-12 rounded-full utkarsh-accent-rule shrink-0"
                  />
                  <p className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-[var(--accent-gold)]">
                    {EVENT_CONFIG.brand.eventContext}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
                  {EVENT_CONFIG.brand.institution}
                </p>
                <p className="text-base font-semibold text-[var(--accent-cyan)]">
                  {EVENT_CONFIG.brand.programme}
                </p>
              </div>

              {/* Organising & Welcoming Batches */}
              <div className="grid grid-cols-2 gap-4 sm:flex sm:items-center sm:gap-8 border-y border-[var(--border-subtle)] py-4">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Organised by</p>
                  <p className="font-display text-sm sm:text-lg font-bold text-[var(--text-primary)] font-mono-tabular">
                    Batch {EVENT_CONFIG.brand.organisingBatch}
                  </p>
                </div>
                <span aria-hidden="true" className="hidden sm:block h-8 w-px bg-[var(--border-strong)]" />
                <div className="border-l border-[var(--border-strong)] pl-4 sm:border-l-0 sm:pl-0">
                  <p className="text-xs text-[var(--text-muted)]">Welcoming</p>
                  <p className="font-display text-sm sm:text-lg font-bold text-[var(--accent-primary)] font-mono-tabular">
                    Batch {EVENT_CONFIG.brand.welcomingBatch}
                  </p>
                </div>
              </div>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                {EVENT_CONFIG.hero.welcomeLead}
              </p>

              {/* Primary + Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="relative inline-flex">
                  <SpiderCrawlerOrnament disabled={reducedMotion || ambientPaused} />
                  <button
                    type="button"
                    onClick={onExploreActivities}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold text-[var(--accent-on-primary)] whitespace-nowrap shrink-0 transition-transform duration-200 hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 cursor-pointer"
                  >
                    <span>{EVENT_CONFIG.hero.primaryCta}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="relative inline-flex">
                  <FloatingSticker
                    emoji="💌"
                    motion="peek"
                    delayMs={400}
                    className="absolute -top-2.5 -right-2.5 text-lg z-10"
                  />
                  <button
                    type="button"
                    onClick={onOpenInvitation}
                    className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 transition-colors hover:bg-[var(--bg-surface-alt)] cursor-pointer"
                  >
                    <MailOpen className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
                    <span>{EVENT_CONFIG.hero.secondaryCta}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Hero Interactive Floating Kinetic Typography */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <KineticWaveText
                lines={EVENT_CONFIG.hero.floatingHeadlineLines}
                theme={theme}
                paused={ambientPaused}
                reducedMotion={reducedMotion}
              />
            </div>
          </div>
        </div>
      </section>

      {/* A. WELCOME SECTION + B. EVENT HIGHLIGHTS BENTO */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold text-[var(--accent-primary)]">
              {EVENT_CONFIG.welcome.eyebrow}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {EVENT_CONFIG.welcome.heading}
            </h2>
          </div>
          <div className="lg:col-span-7 space-y-4 text-base leading-relaxed text-[var(--text-secondary)]">
            {EVENT_CONFIG.welcome.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              Date, Time, Venue &amp; Highlights
            </h2>
            <FloatingSticker emoji="🎊" motion="wiggle" className="text-xl sm:text-2xl" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
            {EVENT_CONFIG.highlights.map((item, index) => {
              const cleanSpan = index < 3 ? 'md:col-span-2' : 'md:col-span-3';
              const highlightEmojis = ['📅', '⏰', '📍', '🤝', '🌟'] as const;
              const isVenueCard = item.label === 'Venue';
              const previousVenue = 'previousValue' in item ? item.previousValue : undefined;

              return (
                <div
                  key={item.label}
                  className={`surface-card relative rounded-2xl p-6 flex flex-col justify-between gap-4 ${cleanSpan} ${
                    isVenueCard
                      ? 'border-[var(--accent-gold)]/55 bg-[var(--bg-surface)]'
                      : ''
                  }`}
                >
                  {isVenueCard && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
                    >
                      <span className="absolute inset-x-0 top-0 h-[2.5px] bg-[var(--accent-gold)]" />
                    </div>
                  )}
                  <FloatingSticker
                    emoji={highlightEmojis[index] ?? '✨'}
                    motion="bob"
                    delayMs={index * 220}
                    className="absolute -top-3 right-4 text-xl"
                  />
                  <div className="space-y-2">
                    <p
                      className={`text-xs font-semibold ${
                        isVenueCard
                          ? 'text-[var(--accent-gold)]'
                          : 'font-medium text-[var(--accent-primary)]'
                      }`}
                    >
                      0{index + 1}. {item.label}
                      {isVenueCard && (
                        <>
                          {' '}
                          <span aria-hidden="true">&middot;</span> Updated
                        </>
                      )}
                    </p>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                      {item.value}
                    </h3>
                    {isVenueCard && previousVenue && (
                      <p className="text-xs font-medium text-[var(--text-muted)]">
                        Updated from{' '}
                        <span className="line-through decoration-[var(--accent-gold)]/70">
                          {previousVenue}
                        </span>
                      </p>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.note}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Star-Marked Final Venue Update Notice */}
          <aside
            role="note"
            aria-label="Important final venue update"
            className="relative overflow-hidden rounded-2xl border border-[var(--accent-gold)]/45 bg-[var(--accent-gold-soft)] px-5 py-4 sm:px-6 sm:py-5"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[var(--accent-gold)]/75"
            />
            <div className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="mt-0.5 shrink-0 font-display text-lg sm:text-xl font-bold leading-none text-[var(--accent-gold)]"
              >
                &#9733;
              </span>
              <div className="space-y-1">
                <p className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Important Venue Update &middot; Final Venue:{' '}
                  <span className="text-[var(--accent-gold)]">
                    {EVENT_CONFIG.details.venueName}
                  </span>
                </p>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                  <span className="font-semibold text-[var(--text-primary)]">*Note:</span>{' '}
                  The venue has been updated from{' '}
                  <span className="line-through text-[var(--text-muted)]">
                    {EVENT_CONFIG.details.previousVenueName}
                  </span>{' '}
                  to{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {EVENT_CONFIG.details.venueName}
                  </strong>
                  , {EVENT_CONFIG.details.venueInstitution}. Please note that{' '}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    {EVENT_CONFIG.details.venueName} is the final confirmed venue
                  </strong>{' '}
                  &mdash; even though the integrated invitation card still mentions{' '}
                  {EVENT_CONFIG.details.previousVenueName}.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* C. ACTIVITIES PREVIEW */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-cyan)]">
              Main Stage Lineup
            </p>
            <div className="inline-flex items-center gap-3">
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                Three Stages. Endless Expression.
              </h2>
              <FloatingSticker emoji="🎶" motion="bob" className="text-2xl sm:text-3xl" />
            </div>
          </div>

          <button
            type="button"
            onClick={onExploreActivities}
            className="inline-flex min-h-[44px] items-center gap-2 self-start sm:self-auto text-sm font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-primary-hover)] transition-colors cursor-pointer"
          >
            <span>See all activity details</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {EVENT_CONFIG.activities.map((activity, idx) => {
            const cardSticker =
              activity.id === 'singing' ? '🎤' : activity.id === 'dance' ? '🕺' : '🎭';
            return (
              <div key={activity.id} className="relative flex flex-col">
                <FloatingSticker
                  emoji={cardSticker}
                  motion="peek"
                  delayMs={idx * 260}
                  className="absolute -top-3.5 right-4 z-20 text-2xl"
                />
                <article className="surface-card group flex flex-1 flex-col overflow-hidden rounded-2xl">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#0c0d1c]">
                    <ResilientImage
                      src={activity.image}
                      alt={activity.imageAlt}
                      fallbackLabel={activity.title}
                      fallbackAccent={activity.accentToken}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-white">
                      <span className="font-mono-tabular text-xs font-medium text-white/85">
                        {activity.indexLabel}. {activity.subtitle}
                      </span>
                      {activity.id === 'singing' && (
                        <Mic2 className="h-4 w-4 text-violet-300" aria-hidden="true" />
                      )}
                      {activity.id === 'dance' && (
                        <Waves className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                      )}
                      {activity.id === 'acting' && (
                        <Theater className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                    <div className="space-y-2.5">
                      <h3 className="font-display text-2xl font-bold text-[var(--text-primary)]">
                        {activity.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {activity.tagline}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {activity.formats.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
                      <button
                        type="button"
                        onClick={() => onRegisterActivity(activity)}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[var(--accent-primary-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] cursor-pointer"
                      >
                        <span>Register for {activity.title}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* C2. UTKARSH MEMORIES SECTION */}
      <MemoriesSection />

      {/* D. DRESS CODE GUIDELINES SECTION */}
      <section
        aria-labelledby="dress-code-heading"
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--accent-primary)]">
            Event Guidelines
          </p>
          <div className="inline-flex items-center gap-3">
            <h2
              id="dress-code-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              Dress Code Guidelines
            </h2>
            <FloatingSticker emoji="✨" motion="wiggle" className="text-2xl" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="relative">
            <FloatingSticker
              emoji="🤵"
              motion="bob"
              className="absolute -top-3.5 right-5 z-20 text-2xl"
            />
            <button
              type="button"
              onClick={() => onOpenDressCode('boys')}
              className="surface-card group relative w-full overflow-hidden rounded-2xl p-8 text-left transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-2xl opacity-60 transition-opacity group-hover:opacity-90"
                style={{ background: 'radial-gradient(circle, var(--glow-violet), transparent 70%)' }}
              />
              <div className="relative flex items-center justify-between gap-4">
                <div className="space-y-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                    Dress Code Guidelines for Boys
                  </h3>
                  <p className="text-xs font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1.5">
                    <span>Open Document</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </p>
                </div>
              </div>
            </button>
          </div>

          <div className="relative">
            <FloatingSticker
              emoji="👗"
              motion="bob"
              delayMs={320}
              className="absolute -top-3.5 right-5 z-20 text-2xl"
            />
            <button
              type="button"
              onClick={() => onOpenDressCode('girls')}
              className="surface-card group relative w-full overflow-hidden rounded-2xl p-8 text-left transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent-cyan)] cursor-pointer"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-2xl opacity-60 transition-opacity group-hover:opacity-90"
                style={{ background: 'radial-gradient(circle, var(--glow-cyan), transparent 70%)' }}
              />
              <div className="relative flex items-center justify-between gap-4">
                <div className="space-y-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)]">
                    <FileText className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                    Dress Code Guidelines for Girls
                  </h3>
                  <p className="text-xs font-semibold text-[var(--accent-cyan)] inline-flex items-center gap-1.5">
                    <span>Open Document</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* F. CONTACT US SECTION */}
      <ContactSection />

      {/* G. COMPACT OPTIONAL FEEDBACK BOX (HOMEPAGE ONLY) */}
      <FeedbackSection />
    </div>
  );
}
