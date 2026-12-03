import { ArrowRight, Code2, MailOpen, Palette, Users } from 'lucide-react';
import { FacultySection } from '../components/FacultySection';
import { EVENT_CONFIG } from '../config/eventConfig';

interface AboutUsPageProps {
  onExploreActivities: () => void;
  onOpenInvitation: () => void;
}

export function AboutUsPage({
  onExploreActivities,
  onOpenInvitation,
}: AboutUsPageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-20">
      {/* Header & Celebration Introduction */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--accent-gold)]">
            {EVENT_CONFIG.about.eyebrow}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
            {EVENT_CONFIG.about.heading}
          </h1>
        </div>

        <div className="lg:col-span-6 space-y-5 text-base leading-relaxed text-[var(--text-secondary)]">
          <p>{EVENT_CONFIG.about.institutionDescription}</p>
          <p>{EVENT_CONFIG.about.partyDescription}</p>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            <span aria-hidden="true" className="mr-1.5 font-bold text-[var(--accent-gold)]">
              &#9733;
            </span>
            <span className="font-semibold text-[var(--text-primary)]">*Venue Update:</span>{' '}
            Updated from{' '}
            <span className="line-through text-[var(--text-muted)]">
              {EVENT_CONFIG.details.previousVenueName}
            </span>{' '}
            to{' '}
            <strong className="font-semibold text-[var(--text-primary)]">
              {EVENT_CONFIG.details.venueName}
            </strong>{' '}
            (Final Venue).
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onExploreActivities}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              <span>Explore Activities</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenInvitation}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors cursor-pointer"
            >
              <MailOpen className="h-4 w-4 text-[var(--accent-cyan)]" aria-hidden="true" />
              <span>View Invitation</span>
            </button>
          </div>
        </div>
      </section>

      {/* Our Esteemed Faculty — Placed respectfully above the student Organising Team */}
      <FacultySection />

      {/* Organising Team Profiles — Second Year, 3rd Semester (Batch 2025–2027) */}
      <section className="space-y-8 border-t border-[var(--border-subtle)] pt-14">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cyan)]">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>
                Behind {EVENT_CONFIG.brand.title} &middot; {EVENT_CONFIG.brand.eventContext}
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {EVENT_CONFIG.about.teamHeading}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {EVENT_CONFIG.about.teamSubheading}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {EVENT_CONFIG.about.teamMembers.map((member, index) => {
            const isDeveloper = member.responsibility.toLowerCase() === 'developer';
            const isDesigner = member.responsibility.toLowerCase().includes('designer');
            return (
              <article
                key={member.id}
                className="surface-card flex flex-col overflow-hidden rounded-2xl"
              >
                <div className="relative aspect-[4/3] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#19163a] via-[#1b1a33] to-[#0f2636] p-4 text-white">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        index % 2 === 0
                          ? 'radial-gradient(circle at 25% 25%, rgba(167,139,250,0.5), transparent 60%)'
                          : 'radial-gradient(circle at 75% 30%, rgba(34,211,238,0.45), transparent 60%)',
                    }}
                  />
                  <div className="relative flex h-[78%] aspect-square items-center justify-center overflow-hidden rounded-full border-2 border-white/30 bg-white/10 ring-4 ring-white/10 shadow-lg">
                    {member.photoUrl ? (
                      member.photoFit === 'zoom-out' ? (
                        <>
                          <img
                            src={member.photoUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover object-center blur-md opacity-85"
                          />
                          <img
                            src={member.photoUrl}
                            alt={`${member.displayName} — ${member.role}`}
                            referrerPolicy="no-referrer"
                            className="relative z-10 h-full w-full object-contain object-center"
                            style={{
                              WebkitMaskImage:
                                'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%)',
                              maskImage:
                                'linear-gradient(to right, transparent 0%, black 15%, black 85%, transparent 100%)',
                            }}
                          />
                        </>
                      ) : (
                        <img
                          src={member.photoUrl}
                          alt={`${member.displayName} — ${member.role}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top"
                        />
                      )
                    ) : (
                      <span className="font-display text-2xl sm:text-3xl font-bold tracking-wider">
                        {member.initials}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)]">
                    {isDeveloper && (
                      <Code2 className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                    )}
                    {isDesigner && (
                      <Palette className="h-3.5 w-3.5 text-[var(--accent-cyan)]" aria-hidden="true" />
                    )}
                    <span className={isDeveloper || isDesigner ? 'text-[var(--accent-cyan)]' : undefined}>
                      {isDeveloper ? 'Developer' : member.responsibility}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)] leading-snug">
                    {member.displayName}
                    {isDeveloper && (
                      <span className="ml-1.5 text-xs font-semibold text-[var(--accent-cyan)]">
                        (DEVELOPER)
                      </span>
                    )}
                    {isDesigner && (
                      <span className="ml-1.5 text-xs font-semibold text-[var(--accent-cyan)]">
                        (UX/UI designer)
                      </span>
                    )}
                  </h3>
                  <p className="text-xs font-medium text-[var(--text-muted)]">{member.role}</p>
                  <p className="pt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {member.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
