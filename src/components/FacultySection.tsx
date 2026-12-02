import { useState } from 'react';
import { EVENT_CONFIG, type FacultyMember } from '../config/eventConfig';

/**
 * Dignified, typography-led Faculty Recognition section for About Us.
 * Distinct from student Organising Team cards through restrained Warm Gold hairlines,
 * flat matte surfaces, square side portrait/monogram frames (never circular),
 * zero decorative glow/shadows, and a smooth compositor-only hover zoom-in interaction.
 */
export function FacultySection() {
  const { faculty } = EVENT_CONFIG.about;

  return (
    <section
      aria-labelledby="esteemed-faculty-heading"
      className="space-y-8 border-t border-[var(--border-subtle)] pt-14"
    >
      <div className="space-y-3 max-w-3xl">
        <p className="text-xs font-semibold tracking-wide text-[var(--accent-gold)]">
          {faculty.eyebrow}
        </p>
        <h2
          id="esteemed-faculty-heading"
          className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]"
        >
          {faculty.heading}
        </h2>
        <p className="text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
          {faculty.intro}
        </p>
      </div>

      <ul
        role="list"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6"
      >
        {faculty.members.map((member) => (
          <li key={member.id} className="flex">
            <FacultyCard member={member} />
          </li>
        ))}
      </ul>
    </section>
  );
}

interface FacultyCardProps {
  member: FacultyMember;
}

function FacultyCard({ member }: FacultyCardProps) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = Boolean(member.photoUrl) && !photoFailed;
  const portraitAlt = [member.displayName, member.designation, member.secondaryRole]
    .filter(Boolean)
    .join(', ');

  return (
    <article className="group relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-5 sm:px-5 sm:py-5 transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:z-10 hover:scale-[1.03] hover:border-[var(--accent-gold)]/55 motion-reduce:hover:scale-100 motion-reduce:transition-none">
      {/* Subtle Warm Gold hairline crown */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[var(--accent-gold)]/45 opacity-60 transition-opacity duration-200 group-hover:opacity-95"
      />

      {/* Crisp rounded-square side portrait / monogram frame (distinct from student circular avatars) */}
      <div className="relative flex h-[72px] w-[72px] sm:h-20 sm:w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)]">
        {showPhoto ? (
          <img
            src={member.photoUrl}
            alt={portraitAlt}
            referrerPolicy="no-referrer"
            onError={() => setPhotoFailed(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <span
            aria-hidden="true"
            className="font-display text-base sm:text-lg font-bold tracking-wider text-[var(--accent-gold)]"
          >
            {member.initials}
          </span>
        )}
      </div>

      {/* Institutional identity — clean unboxed typography */}
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-base sm:text-lg font-bold leading-snug text-[var(--text-primary)]">
          {member.displayName}
        </h3>
        {member.designation && (
          <p className="mt-1 text-xs sm:text-sm font-medium text-[var(--accent-gold)]">
            {member.designation}
          </p>
        )}
        {member.secondaryRole && (
          <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
            {member.secondaryRole}
          </p>
        )}
      </div>
    </article>
  );
}
