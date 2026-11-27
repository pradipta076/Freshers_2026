import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mic2,
  Music,
  Pencil,
  Theater,
  Trash2,
  Waves,
} from 'lucide-react';
import { EVENT_CONFIG, type ActivityConfig } from '../config/eventConfig';
import { FloatingSticker } from '../components/PartyStickers';
import { ResilientImage } from '../components/ResilientImage';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import type { PreparedRegistrationPayload } from '../utils/registrationValidation';

interface ActivitiesPageProps {
  onRegisterActivity: (activity: ActivityConfig) => void;
  onEditRegistration: (entry: PreparedRegistrationPayload) => void;
  onDeleteRegistration: (submissionId: string) => void;
  sessionRegistrations: PreparedRegistrationPayload[];
}

export function ActivitiesPage({
  onRegisterActivity,
  onEditRegistration,
  onDeleteRegistration,
  sessionRegistrations,
}: ActivitiesPageProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 space-y-16">
      <section className="max-w-3xl space-y-4">
        <p className="text-xs font-semibold text-[var(--accent-primary)]">
          {EVENT_CONFIG.brand.name}
        </p>
        <div className="inline-flex items-center gap-3">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)]">
            Step Into the Spotlight.
          </h1>
          <FloatingSticker emoji="🌟" motion="wiggle" className="text-3xl" />
        </div>
        <p className="text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
          Choose your stage below — Singing, Dance, or Acting. Register as a solo performer or with your group.
        </p>
      </section>

      {sessionRegistrations.length > 0 && (
        <section
          aria-label="Saved registrations"
          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--status-success-bg)] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5 text-[var(--status-success)]">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Saved Registrations ({sessionRegistrations.length})
            </h2>
          </div>

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {sessionRegistrations.map((entry) => (
              <li
                key={entry.submissionId}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)]">
                    <span className="capitalize">
                      {entry.activity} · {entry.participationType}
                    </span>
                    <span className="font-mono-tabular text-[var(--text-muted)]">
                      {entry.submissionId}
                    </span>
                  </div>
                  <p className="font-medium text-[var(--text-primary)]">
                    {entry.teamName ? `${entry.teamName} — ` : ''}
                    {entry.teamLeaderName || entry.studentName}
                  </p>
                  {entry.teamLeaderEmail && (
                    <p className="text-[var(--text-muted)] truncate">
                      Leader: {entry.teamLeaderEmail}
                    </p>
                  )}
                  {entry.teamMembers && entry.teamMembers.length > 0 && (
                    <p className="text-[var(--text-secondary)]">
                      Members ({entry.teamMembers.length}):{' '}
                      {entry.teamMembers
                        .map((m) => (typeof m === 'string' ? m : `${m.name} (${m.email})`))
                        .join(', ')}
                    </p>
                  )}
                  <p className="text-[var(--text-muted)] truncate">
                    {entry.songName
                      ? `${entry.songName} · ${entry.songLanguage}`
                      : `${entry.performanceTitle} · ${entry.performanceType}`}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                  <button
                    type="button"
                    onClick={() => onEditRegistration(entry)}
                    aria-label={`Edit registration ${entry.submissionId}`}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRegistration(entry.submissionId)}
                    aria-label={`Remove registration ${entry.submissionId}`}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="space-y-12">
        {EVENT_CONFIG.activities.map((activity, index) => (
          <ActivityShowcaseCard
            key={activity.id}
            activity={activity}
            reversed={index % 2 === 1}
            onRegister={() => onRegisterActivity(activity)}
          />
        ))}
      </div>
    </div>
  );
}

interface ActivityShowcaseCardProps {
  activity: ActivityConfig;
  reversed: boolean;
  onRegister: () => void;
}

function ActivityShowcaseCard({
  activity,
  reversed,
  onRegister,
}: ActivityShowcaseCardProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: Number((-y * 5).toFixed(2)), ry: Number((x * 6).toFixed(2)) });
  };

  return (
    <article className="surface-card overflow-hidden rounded-3xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch">
        <div
          className={`relative lg:col-span-5 ${reversed ? 'lg:order-2' : ''}`}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
        >
          <div
            className="relative h-full min-h-[280px] sm:min-h-[340px] overflow-hidden bg-[#0a0c1b]"
            style={{
              transform: reducedMotion
                ? undefined
                : `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <ResilientImage
              src={activity.image}
              alt={activity.imageAlt}
              fallbackLabel={activity.title}
              fallbackAccent={activity.accentToken}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between text-white">
              <div>
                <p className="font-mono-tabular text-xs text-white/75">
                  {activity.indexLabel}. {activity.subtitle}
                </p>
                <p className="mt-1 font-display text-2xl font-bold">{activity.title}</p>
              </div>

              {activity.id === 'singing' && (
                <div aria-hidden="true" className="flex items-end gap-1 h-8">
                  {[0.6, 1, 0.45, 0.85, 0.55].map((scale, i) => (
                    <span
                      key={i}
                      className="animate-eq-bar w-1 rounded-full bg-violet-300"
                      style={{
                        height: `${Math.round(scale * 28)}px`,
                        animationDelay: `${i * 180}ms`,
                      }}
                    />
                  ))}
                </div>
              )}

              {activity.id === 'dance' && (
                <Waves className="h-7 w-7 text-cyan-300" aria-hidden="true" />
              )}

              {activity.id === 'acting' && (
                <Theater className="h-7 w-7 text-fuchsia-300" aria-hidden="true" />
              )}
            </div>
          </div>
        </div>

        <div
          className={`lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between space-y-6 ${
            reversed ? 'lg:order-1' : ''
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)]">
              {activity.id === 'singing' && <Mic2 className="h-4 w-4" aria-hidden="true" />}
              {activity.id === 'dance' && <Music className="h-4 w-4" aria-hidden="true" />}
              {activity.id === 'acting' && <Theater className="h-4 w-4" aria-hidden="true" />}
              <span>{activity.subtitle}</span>
            </div>

            <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {activity.title}
            </h2>

            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {activity.description}
            </p>

            <dl className="grid grid-cols-1 gap-4 border-y border-[var(--border-subtle)] py-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-[var(--text-muted)]">Formats Welcome</dt>
                <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                  {activity.formats.join(' · ')}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[var(--text-muted)]">Suggested Duration</dt>
                <dd className="mt-1 text-sm font-medium text-[var(--text-primary)]">
                  {activity.durationPlaceholder}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-[var(--text-muted)]">Stage Note</dt>
                <dd className="mt-1 text-sm text-[var(--text-secondary)]">
                  {activity.stageGuide}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-4">
            <button
              type="button"
              onClick={onRegister}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] whitespace-nowrap shrink-0 transition-transform duration-200 hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 cursor-pointer"
            >
              <span>Register for {activity.title}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
