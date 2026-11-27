import {
  ArrowRight,
  FileText,
  MailOpen,
  Mic2,
  Sparkles,
  Theater,
  Waves,
} from 'lucide-react';
import { EVENT_CONFIG, type ActivityConfig } from '../config/eventConfig';
import { AmbientCanvas } from '../components/AmbientCanvas';
import { ContactSection } from '../components/ContactSection';
import { KineticWaveText } from '../components/KineticWaveText';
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
      {/* HERO SECTION — Restored original 2-column vibrant festival layout & starfield */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-[540px] w-[780px] -translate-x-1/2 rounded-full blur-3xl"
          style={{
            background:
              'radial-gradient(circle, var(--glow-violet) 0%, var(--glow-cyan) 48%, transparent 74%)',
          }}
        />

        <AmbientCanvas theme={theme} paused={ambientPaused} />

        <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 sm:pb-20 lg:px-10 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Hero Editorial Column */}
            <div className="flex flex-col justify-center lg:col-span-6 space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs sm:text-sm font-semibold tracking-wide text-[var(--accent-primary)]">
                  {EVENT_CONFIG.brand.welcomePrefix}
                </p>
                <h1 className="font-display text-[clamp(2.65rem,5.2vw,4.5rem)] font-bold leading-[1.03] tracking-tight">
                  <span className="gradient-headline">{EVENT_CONFIG.brand.name}</span>
                </h1>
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
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <button
                  type="button"
                  onClick={onExploreActivities}
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold text-[var(--accent-on-primary)] whitespace-nowrap shrink-0 transition-transform duration-200 hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 cursor-pointer"
                >
                  <span>{EVENT_CONFIG.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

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
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
            Date, Time, Venue &amp; Highlights
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
            {EVENT_CONFIG.highlights.map((item, index) => {
              const cleanSpan = index < 3 ? 'md:col-span-2' : 'md:col-span-3';
              return (
                <div
                  key={item.label}
                  className={`surface-card rounded-2xl p-6 flex flex-col justify-between gap-4 ${cleanSpan}`}
                >
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[var(--accent-primary)]">
                      0{index + 1}. {item.label}
                    </p>
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                      {item.value}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.note}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* C. ACTIVITIES PREVIEW */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--accent-cyan)]">
              Main Stage Lineup
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              Three Stages. Endless Expression.
            </h2>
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
          {EVENT_CONFIG.activities.map((activity) => (
            <article
              key={activity.id}
              className="surface-card group flex flex-col overflow-hidden rounded-2xl"
            >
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
          ))}
        </div>
      </section>

      {/* D. RESTORED ORIGINAL VIEW INVITATION CARD */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-gradient-to-br from-[#12122b] via-[#1f1645] to-[#0e2638] p-8 sm:p-12 text-white shadow-2xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-cyan-400/15 blur-3xl"
          />

          <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-cyan-300">
                Official Invitation
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                {EVENT_CONFIG.brand.name} Invitation
              </h2>
              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-white/80">
                Organised by Batch {EVENT_CONFIG.brand.organisingBatch} welcoming Batch{' '}
                {EVENT_CONFIG.brand.welcomingBatch}. Open the official invitation for{' '}
                {EVENT_CONFIG.brand.name}.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onOpenInvitation}
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#12122b] transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
                >
                  <MailOpen className="h-4 w-4" aria-hidden="true" />
                  <span>View Invitation</span>
                </button>
              </div>
            </div>

            {/* Restored interactive layered glass preview card */}
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={onOpenInvitation}
                aria-label="Open invitation viewer"
                className="group relative block w-full rounded-2xl border border-white/20 bg-white/10 p-6 text-left backdrop-blur-md transition-transform duration-300 hover:-translate-y-1 cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>Official Invite</span>
                  <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                </div>
                <p className="mt-6 font-display text-2xl font-bold text-white">
                  {EVENT_CONFIG.brand.name}
                </p>
                <p className="mt-1 text-xs text-white/80">
                  {EVENT_CONFIG.details.venueName}
                </p>
                <p className="mt-1 font-mono-tabular text-xs text-white/70">
                  {EVENT_CONFIG.details.date} · {EVENT_CONFIG.details.time}
                </p>
                <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-xs font-semibold text-cyan-200">
                  <span>Open Invitation</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* E. DRESS CODE GUIDELINES SECTION (Old Midnight Spectrum removed, attractive layout preserved) */}
      <section
        aria-labelledby="dress-code-heading"
        className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--accent-primary)]">
            Event Guidelines
          </p>
          <h2
            id="dress-code-heading"
            className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
          >
            Dress Code Guidelines
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <button
            type="button"
            onClick={() => onOpenDressCode('boys')}
            className="surface-card group relative overflow-hidden rounded-2xl p-8 text-left transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent-primary)] cursor-pointer"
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

          <button
            type="button"
            onClick={() => onOpenDressCode('girls')}
            className="surface-card group relative overflow-hidden rounded-2xl p-8 text-left transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent-cyan)] cursor-pointer"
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
      </section>

      {/* F. CONTACT US SECTION */}
      <ContactSection />
    </div>
  );
}
