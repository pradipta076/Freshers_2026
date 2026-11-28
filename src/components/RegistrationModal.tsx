import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Globe,
  Loader2,
  Mail,
  Mic2,
  Music2,
  Phone,
  Plus,
  Sparkles,
  Theater,
  Trash2,
  User,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { EVENT_CONFIG, type ActivityConfig } from '../config/eventConfig';
import {
  formatFriendlyFirestoreError,
  submitRegistrationToFirestore,
} from '../services/registrationService';
import {
  countValidationErrors,
  createEmptyMember,
  createInitialFormValues,
  normalizeStoredTeamMembers,
  validateRegistrationForm,
  type ParticipationType,
  type PreparedRegistrationPayload,
  type RegistrationFormErrors,
  type RegistrationFormValues,
  type TeamMemberEntry,
} from '../utils/registrationValidation';

interface RegistrationModalProps {
  activity: ActivityConfig | null;
  initialEntry?: PreparedRegistrationPayload | null;
  onClose: () => void;
  onSubmitted: (payload: PreparedRegistrationPayload) => void;
}

export function RegistrationModal({
  activity,
  initialEntry = null,
  onClose,
  onSubmitted,
}: RegistrationModalProps) {
  const [values, setValues] = useState<RegistrationFormValues>(createInitialFormValues);
  const [errors, setErrors] = useState<RegistrationFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedPayload, setSubmittedPayload] = useState<PreparedRegistrationPayload | null>(
    null
  );

  const submittingLockRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const activityId = activity?.id ?? null;
  const editKey = initialEntry?.submissionId ?? 'new';

  useEffect(() => {
    if (!activityId) return;

    if (initialEntry) {
      const standardLangs = EVENT_CONFIG.formOptions.songLanguages as readonly string[];
      const isCustomLang =
        Boolean(initialEntry.songLanguage) && !standardLangs.includes(initialEntry.songLanguage!);
      const normalizedMembers = normalizeStoredTeamMembers(
        initialEntry.teamMembers as Array<TeamMemberEntry | string> | undefined
      );
      const hydratedMembers =
        normalizedMembers.length >= 2
          ? normalizedMembers
          : normalizedMembers.length === 1
            ? [normalizedMembers[0], createEmptyMember()]
            : [createEmptyMember(), createEmptyMember()];

      setValues({
        studentName: initialEntry.studentName,
        contactNumber: initialEntry.contactNumber,
        email: initialEntry.email,
        participationType: initialEntry.participationType,
        teamName: initialEntry.teamName ?? '',
        teamLeaderName: initialEntry.teamLeaderName ?? initialEntry.studentName ?? '',
        teamLeaderEmail: initialEntry.teamLeaderEmail ?? initialEntry.email ?? '',
        teamMembers: hydratedMembers,
        songName: initialEntry.songName ?? '',
        songLanguage: isCustomLang ? 'Other' : initialEntry.songLanguage ?? 'Hindi',
        customSongLanguage: isCustomLang ? initialEntry.songLanguage ?? '' : '',
        performanceTitle: initialEntry.performanceTitle ?? '',
        performanceType: initialEntry.performanceType ?? 'Monologue',
        performanceDescription: initialEntry.performanceDescription ?? '',
      });
    } else {
      setValues(createInitialFormValues());
    }
    setErrors({});
    setSubmitting(false);
    setSubmitError(null);
    submittingLockRef.current = false;
    setSubmittedPayload(null);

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
  }, [activityId, editKey, initialEntry]);

  if (!activity) return null;

  const isMusicOrDance = activity.id === 'singing' || activity.id === 'dance';

  const activityTheme =
    activity.id === 'singing'
      ? {
          ribbon: 'from-violet-500 via-fuchsia-500 to-cyan-400',
          iconBg: 'bg-violet-500/15 text-violet-400 dark:text-violet-300 border-violet-500/25',
          emoji: '🎤',
          subtitle: 'Step up to the mic — solo or with your vocal crew.',
        }
      : activity.id === 'dance'
        ? {
            ribbon: 'from-cyan-400 via-violet-500 to-fuchsia-500',
            iconBg: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/25',
            emoji: '🕺',
            subtitle: 'Bring your rhythm and choreography to the stage.',
          }
        : {
            ribbon: 'from-fuchsia-500 via-violet-500 to-amber-400',
            iconBg: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border-fuchsia-500/25',
            emoji: '🎭',
            subtitle: 'Take center stage with your monologue, skit, or act.',
          };

  const updateField = <K extends keyof RegistrationFormValues>(
    field: K,
    nextValue: RegistrationFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (field in errors) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[field as keyof RegistrationFormErrors];
        return updated;
      });
    }
  };

  const handleParticipationChange = (nextType: ParticipationType) => {
    setValues((prev) => ({ ...prev, participationType: nextType }));
    setErrors((prev) => {
      const updated = { ...prev };
      if (nextType === 'solo') {
        delete updated.teamName;
        delete updated.teamLeaderName;
        delete updated.teamLeaderEmail;
        delete updated.teamMembers;
        delete updated.teamMemberErrors;
      } else {
        delete updated.studentName;
        delete updated.email;
      }
      return updated;
    });
  };

  const handleMemberChange = (
    index: number,
    field: keyof TeamMemberEntry,
    nextValue: string
  ) => {
    setValues((prev) => ({
      ...prev,
      teamMembers: prev.teamMembers.map((member, idx) =>
        idx === index ? { ...member, [field]: nextValue } : member
      ),
    }));

    if (errors.teamMembers || errors.teamMemberErrors?.[index]) {
      setErrors((prev) => {
        const nextMemberErrors = prev.teamMemberErrors ? { ...prev.teamMemberErrors } : undefined;
        if (nextMemberErrors && nextMemberErrors[index]) {
          const updatedRow = { ...nextMemberErrors[index] };
          delete updatedRow[field];
          if (!updatedRow.name && !updatedRow.email) {
            delete nextMemberErrors[index];
          } else {
            nextMemberErrors[index] = updatedRow;
          }
        }
        const hasAnyMemberErr = nextMemberErrors && Object.keys(nextMemberErrors).length > 0;
        return {
          ...prev,
          teamMembers: hasAnyMemberErr ? prev.teamMembers : undefined,
          teamMemberErrors: hasAnyMemberErr ? nextMemberErrors : undefined,
        };
      });
    }
  };

  const handleAddMember = () => {
    setValues((prev) => ({
      ...prev,
      teamMembers: [...prev.teamMembers, createEmptyMember()],
    }));
  };

  const handleRemoveMember = (index: number) => {
    setValues((prev) => {
      if (prev.teamMembers.length <= 1) {
        return { ...prev, teamMembers: [createEmptyMember()] };
      }
      return {
        ...prev,
        teamMembers: prev.teamMembers.filter((_, idx) => idx !== index),
      };
    });
    if (errors.teamMemberErrors) {
      setErrors((prev) => ({ ...prev, teamMembers: undefined, teamMemberErrors: undefined }));
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingLockRef.current) return;

    const validationErrors = validateRegistrationForm(activity.id, values);

    if (countValidationErrors(validationErrors) > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      const firstErrorKey = Object.keys(validationErrors).find((k) => k !== 'teamMemberErrors');
      if (firstErrorKey === 'teamMembers' && validationErrors.teamMemberErrors) {
        const firstIdx = Object.keys(validationErrors.teamMemberErrors)[0];
        const rowErr = validationErrors.teamMemberErrors[Number(firstIdx)];
        const fieldName = rowErr?.name
          ? `teamMemberName_${Number(firstIdx) + 1}`
          : `teamMemberEmail_${Number(firstIdx) + 1}`;
        dialogRef.current?.querySelector<HTMLElement>(`[name="${fieldName}"]`)?.focus();
      } else if (firstErrorKey) {
        dialogRef.current?.querySelector<HTMLElement>(`[name="${firstErrorKey}"]`)?.focus();
      }
      return;
    }

    // Extra guard: ensure group entries include at least 1 non-leader team member
    if (values.participationType === 'group') {
      const leaderEmail = values.teamLeaderEmail.trim().toLowerCase();
      const nonLeaderCount = values.teamMembers.filter((m) => {
        const name = m.name.trim();
        const email = m.email.trim().toLowerCase();
        return name.length >= 2 && (!email || email !== leaderEmail);
      }).length;
      if (nonLeaderCount === 0) {
        setErrors({
          teamMembers: 'Please add at least 1 team member other than the Team Leader.',
        });
        return;
      }
    }

    setErrors({});
    setSubmitError(null);
    submittingLockRef.current = true;
    setSubmitting(true);

    try {
      const saved = await submitRegistrationToFirestore(activity.id, values);
      const payload: PreparedRegistrationPayload = {
        submissionId: saved.registrationId,
        submittedAtIso: saved.submittedAtIso,
        activity: saved.activity,
        studentName: saved.studentName,
        contactNumber: saved.contactNumber,
        email: saved.email,
        participationType: saved.participationType,
        teamName: saved.teamName || undefined,
        teamLeaderName: saved.teamLeaderName || undefined,
        teamLeaderEmail: saved.teamLeaderEmail || undefined,
        teamMembers: saved.teamMembers.length > 0 ? saved.teamMembers : undefined,
        participantCount: saved.participantCount,
        songName: saved.songName || undefined,
        songLanguage: saved.songLanguage || undefined,
        performanceTitle: saved.performanceTitle || undefined,
        performanceType: saved.performanceType || undefined,
        performanceDescription: saved.performanceDescription,
        requiresSeparateAudioSubmission: saved.requiresSeparateAudioSubmission,
      };
      setSubmittedPayload(payload);
      onSubmitted(payload);
    } catch (error) {
      setSubmitError(formatFriendlyFirestoreError(error));
    } finally {
      submittingLockRef.current = false;
      setSubmitting(false);
    }
  };

  const errorCount = countValidationErrors(errors);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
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
        aria-labelledby="registration-dialog-title"
        className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl flex flex-col"
      >
        {/* Top vibrant gradient accent bar */}
        <div
          aria-hidden="true"
          className={`h-1.5 w-full shrink-0 bg-gradient-to-r ${activityTheme.ribbon}`}
        />

        {/* Modal Header — Clean & Non-Repetitive */}
        <div className="relative flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-8 sm:py-5 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${activityTheme.iconBg}`}
            >
              {activity.id === 'singing' && <Mic2 className="h-5 w-5" aria-hidden="true" />}
              {activity.id === 'dance' && <Waves className="h-5 w-5" aria-hidden="true" />}
              {activity.id === 'acting' && <Theater className="h-5 w-5" aria-hidden="true" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="registration-dialog-title"
                  className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] truncate"
                >
                  {activity.title} Registration
                </h2>
                <span aria-hidden="true" className="text-xl leading-none select-none">
                  {activityTheme.emoji}
                </span>
              </div>
              <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)]">
                {activityTheme.subtitle}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${activity.title} registration form`}
            className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-8 sm:py-5">
          {submittedPayload ? (
            <div className="space-y-6" role="status" aria-live="polite">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--status-success-bg)] p-6">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2
                    className="mt-0.5 h-6 w-6 shrink-0 text-[var(--status-success)]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1.5">
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      Registration Confirmed 🎉
                    </h3>
                    <p className="text-sm text-[var(--text-secondary)]">
                      Welcome to{' '}
                      <span className="font-semibold text-[var(--accent-gold)]">
                        {EVENT_CONFIG.brand.title}
                      </span>
                      ,{' '}
                      <span className="font-semibold text-[var(--text-primary)]">
                        {submittedPayload.participationType === 'group'
                          ? `${submittedPayload.teamName} (${submittedPayload.teamLeaderName})`
                          : submittedPayload.studentName}
                      </span>
                      ! Your{' '}
                      <span className="font-semibold text-[var(--text-primary)]">
                        {activity.title} ({submittedPayload.participationType === 'solo' ? 'Solo' : 'Group'})
                      </span>{' '}
                      entry for {EVENT_CONFIG.brand.eventContext} has been saved.
                    </p>
                    <p className="font-mono-tabular text-xs text-[var(--text-muted)] pt-1">
                      Reference: {submittedPayload.submissionId}
                    </p>
                  </div>
                </div>
              </div>

              {submittedPayload.requiresSeparateAudioSubmission && activity.audioReminderText && (
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--accent-cyan-soft)] p-4">
                  <div className="flex items-start gap-3">
                    <Music2
                      className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-cyan)]"
                      aria-hidden="true"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Audio Track Note
                      </p>
                      <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
                        {activity.audioReminderText}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-5 text-xs sm:grid-cols-2">
                {submittedPayload.participationType === 'solo' ? (
                  <>
                    <div>
                      <dt className="text-[var(--text-muted)]">Performer Name</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                        {submittedPayload.studentName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Contact</dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-primary)] break-all">
                        {submittedPayload.contactNumber} · {submittedPayload.email}
                      </dd>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <dt className="text-[var(--text-muted)]">Team Name</dt>
                      <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                        {submittedPayload.teamName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Team Leader</dt>
                      <dd className="mt-0.5 font-medium text-[var(--text-primary)] break-all">
                        {submittedPayload.teamLeaderName} · {submittedPayload.teamLeaderEmail}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--text-muted)]">Leader Mobile</dt>
                      <dd className="mt-0.5 font-mono-tabular font-medium text-[var(--text-primary)]">
                        {submittedPayload.contactNumber}
                      </dd>
                    </div>
                    {submittedPayload.teamMembers && submittedPayload.teamMembers.length > 0 && (
                      <div className="sm:col-span-2">
                        <dt className="text-[var(--text-muted)]">
                          Team Members ({submittedPayload.teamMembers.length})
                        </dt>
                        <dd className="mt-1.5 space-y-1">
                          {submittedPayload.teamMembers.map((member, i) => (
                            <div
                              key={`${member.name}-${member.email}-${i}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5"
                            >
                              <span className="font-medium text-[var(--text-primary)]">
                                {member.name}
                              </span>
                              {member.email ? (
                                <span className="text-[var(--text-secondary)] break-all">
                                  {member.email}
                                </span>
                              ) : (
                                <span className="text-[var(--text-muted)] italic">
                                  Email not provided
                                </span>
                              )}
                            </div>
                          ))}
                        </dd>
                      </div>
                    )}
                  </>
                )}

                {submittedPayload.songName && (
                  <div className="sm:col-span-2">
                    <dt className="text-[var(--text-muted)]">Song &amp; Language</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {submittedPayload.songName} · {submittedPayload.songLanguage}
                    </dd>
                  </div>
                )}
                {submittedPayload.performanceTitle && (
                  <div className="sm:col-span-2">
                    <dt className="text-[var(--text-muted)]">Performance</dt>
                    <dd className="mt-0.5 font-semibold text-[var(--text-primary)]">
                      {submittedPayload.performanceTitle} · {submittedPayload.performanceType}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setValues(createInitialFormValues());
                    setSubmittedPayload(null);
                  }}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
                >
                  Submit Another Entry
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-primary)] px-6 py-2 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form id="activity-registration-form" onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-error)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {errorCount > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-error)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Please review the {errorCount} highlighted{' '}
                    {errorCount === 1 ? 'field' : 'fields'} below before submitting.
                  </span>
                </div>
              )}

              {/* Participation Type Switcher */}
              <fieldset className="space-y-2.5">
                <legend className="text-xs font-semibold tracking-wide text-[var(--text-muted)]">
                  Choose Participation Mode <span className="text-[var(--status-error)]">*</span>
                </legend>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={values.participationType === 'solo'}
                    onClick={() => handleParticipationChange('solo')}
                    className={`group relative flex min-h-[60px] items-center justify-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer ${
                      values.participationType === 'solo'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--accent-primary)]/40'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        values.participationType === 'solo'
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">Solo</span>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Individual stage act
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={values.participationType === 'group'}
                    onClick={() => handleParticipationChange('group')}
                    className={`group relative flex min-h-[60px] items-center justify-center gap-3 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer ${
                      values.participationType === 'group'
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--accent-primary)]/40'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        values.participationType === 'group'
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      <Users className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">Group</span>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Duet or team entry
                      </span>
                    </div>
                  </button>
                </div>
              </fieldset>

              {/* Step 1: Solo Performer Details OR Group Team & Leader Details */}
              {values.participationType === 'solo' ? (
                <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/70 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-primary)]">
                      01.
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Performer Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <FormField
                        id="reg-student-name"
                        name="studentName"
                        label="Student Name"
                        required
                        icon={<User className="h-4 w-4" aria-hidden="true" />}
                        value={values.studentName}
                        onChange={(v) => updateField('studentName', v)}
                        error={errors.studentName}
                        placeholder="Enter your full name"
                        autoComplete="name"
                      />
                    </div>
                    <FormField
                      id="reg-contact"
                      name="contactNumber"
                      label="Mobile Number"
                      type="tel"
                      required
                      icon={<Phone className="h-4 w-4" aria-hidden="true" />}
                      value={values.contactNumber}
                      onChange={(v) => updateField('contactNumber', v)}
                      error={errors.contactNumber}
                      placeholder="10-digit mobile number"
                      autoComplete="tel"
                    />
                    <FormField
                      id="reg-email"
                      name="email"
                      label="Email ID"
                      type="email"
                      required
                      icon={<Mail className="h-4 w-4" aria-hidden="true" />}
                      value={values.email}
                      onChange={(v) => updateField('email', v)}
                      error={errors.email}
                      placeholder="Enter your email ID"
                      autoComplete="email"
                    />
                  </div>
                </section>
              ) : (
                <>
                  <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/70 p-4 sm:p-5 space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-primary)]">
                        01.
                      </span>
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        Team &amp; Leader Details
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <FormField
                        id="reg-team-name"
                        name="teamName"
                        label="Team Name"
                        required
                        icon={<Users className="h-4 w-4" aria-hidden="true" />}
                        value={values.teamName}
                        onChange={(v) => updateField('teamName', v)}
                        error={errors.teamName}
                        placeholder="Enter your team name"
                      />
                      <FormField
                        id="reg-team-leader"
                        name="teamLeaderName"
                        label="Team Leader Name"
                        required
                        icon={<Crown className="h-4 w-4" aria-hidden="true" />}
                        value={values.teamLeaderName}
                        onChange={(v) => updateField('teamLeaderName', v)}
                        error={errors.teamLeaderName}
                        placeholder="Enter team leader name"
                      />
                      <FormField
                        id="reg-team-leader-email"
                        name="teamLeaderEmail"
                        label="Team Leader Email ID"
                        type="email"
                        required
                        icon={<Mail className="h-4 w-4" aria-hidden="true" />}
                        value={values.teamLeaderEmail}
                        onChange={(v) => updateField('teamLeaderEmail', v)}
                        error={errors.teamLeaderEmail}
                        placeholder="leader@example.com"
                        autoComplete="email"
                      />
                      <FormField
                        id="reg-contact"
                        name="contactNumber"
                        label="Team Leader Mobile Number"
                        type="tel"
                        required
                        icon={<Phone className="h-4 w-4" aria-hidden="true" />}
                        value={values.contactNumber}
                        onChange={(v) => updateField('contactNumber', v)}
                        error={errors.contactNumber}
                        placeholder="10-digit mobile number"
                        autoComplete="tel"
                      />
                    </div>
                  </section>

                  {/* Step 2 (Group Only): Dynamic Team Members (Name required; Email ID optional) */}
                  <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/70 p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-cyan)]">
                          02.
                        </span>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          Team Members <span className="text-[var(--status-error)]">*</span>
                        </h3>
                        <span className="font-mono-tabular text-xs text-[var(--text-muted)]">
                          · {values.teamMembers.length}{' '}
                          {values.teamMembers.length === 1 ? 'slot' : 'slots'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddMember}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Member</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {values.teamMembers.map((member, index) => {
                        const rowErr = errors.teamMemberErrors?.[index];
                        return (
                          <div
                            key={index}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-tabular text-xs font-semibold text-[var(--text-muted)]">
                                Member {String(index + 1).padStart(2, '0')}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(index)}
                                aria-label={`Remove Team Member ${index + 1}`}
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--status-error)] hover:bg-[var(--status-error-bg)] transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div className="space-y-1">
                                <label
                                  htmlFor={`reg-member-name-${index}`}
                                  className="block text-[11px] font-semibold text-[var(--text-secondary)]"
                                >
                                  Team Member Name
                                </label>
                                <div className="relative">
                                  <User
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                                    aria-hidden="true"
                                  />
                                  <input
                                    id={`reg-member-name-${index}`}
                                    name={`teamMemberName_${index + 1}`}
                                    type="text"
                                    value={member.name}
                                    onChange={(e) =>
                                      handleMemberChange(index, 'name', e.target.value)
                                    }
                                    placeholder={`Member ${index + 1} full name`}
                                    aria-invalid={Boolean(rowErr?.name)}
                                    className={`min-h-[42px] w-full rounded-xl border bg-[var(--bg-surface-alt)]/50 pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 ${
                                      rowErr?.name
                                        ? 'border-[var(--status-error)]'
                                        : 'border-[var(--border-strong)]'
                                    }`}
                                  />
                                </div>
                                {rowErr?.name && <FieldError message={rowErr.name} />}
                              </div>

                              <div className="space-y-1">
                                <label
                                  htmlFor={`reg-member-email-${index}`}
                                  className="block text-[11px] font-semibold text-[var(--text-secondary)]"
                                >
                                  Team Member Email ID{' '}
                                  <span className="font-normal text-[var(--text-muted)]">
                                    (Optional)
                                  </span>
                                </label>
                                <div className="relative">
                                  <Mail
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]"
                                    aria-hidden="true"
                                  />
                                  <input
                                    id={`reg-member-email-${index}`}
                                    name={`teamMemberEmail_${index + 1}`}
                                    type="email"
                                    value={member.email}
                                    onChange={(e) =>
                                      handleMemberChange(index, 'email', e.target.value)
                                    }
                                    placeholder={`Optional (e.g. member${index + 1}@example.com)`}
                                    aria-invalid={Boolean(rowErr?.email)}
                                    className={`min-h-[42px] w-full rounded-xl border bg-[var(--bg-surface-alt)]/50 pl-9 pr-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 ${
                                      rowErr?.email
                                        ? 'border-[var(--status-error)]'
                                        : 'border-[var(--border-strong)]'
                                    }`}
                                  />
                                </div>
                                {rowErr?.email && <FieldError message={rowErr.email} />}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {errors.teamMembers && <FieldError message={errors.teamMembers} />}
                  </section>
                </>
              )}

              {/* Performance Section */}
              {isMusicOrDance ? (
                <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/70 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-primary)]">
                      {values.participationType === 'group' ? '03.' : '02.'}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      {activity.title} Track &amp; Performance Info
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="reg-song-name"
                      name="songName"
                      label="Song Name"
                      required
                      icon={<Music2 className="h-4 w-4" aria-hidden="true" />}
                      value={values.songName}
                      onChange={(v) => updateField('songName', v)}
                      error={errors.songName}
                      placeholder="Song title or medley name"
                    />

                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-song-language"
                        className="block text-xs font-semibold text-[var(--text-primary)]"
                      >
                        Song Language <span className="text-[var(--status-error)]">*</span>
                      </label>
                      <div className="relative">
                        <Globe
                          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
                          aria-hidden="true"
                        />
                        <select
                          id="reg-song-language"
                          name="songLanguage"
                          value={values.songLanguage}
                          onChange={(e) => updateField('songLanguage', e.target.value)}
                          aria-invalid={Boolean(errors.songLanguage)}
                          className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-10 pr-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                        >
                          {EVENT_CONFIG.formOptions.songLanguages.map((lang) => (
                            <option key={lang} value={lang}>
                              {lang}
                            </option>
                          ))}
                        </select>
                      </div>
                      {errors.songLanguage && <FieldError message={errors.songLanguage} />}
                    </div>
                  </div>

                  {values.songLanguage === 'Other' && (
                    <FormField
                      id="reg-custom-language"
                      name="customSongLanguage"
                      label="Specify Song Language"
                      required
                      icon={<Globe className="h-4 w-4" aria-hidden="true" />}
                      value={values.customSongLanguage}
                      onChange={(v) => updateField('customSongLanguage', v)}
                      error={errors.customSongLanguage}
                      placeholder="Enter language or style"
                    />
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="reg-description"
                      className="block text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Performance Notes (Optional)
                    </label>
                    <textarea
                      id="reg-description"
                      name="performanceDescription"
                      rows={3}
                      value={values.performanceDescription}
                      onChange={(e) => updateField('performanceDescription', e.target.value)}
                      placeholder="Share any brief note about your song, style, or stage cue."
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                    />
                  </div>
                </section>
              ) : (
                <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/70 p-4 sm:p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--accent-primary)]">
                      {values.participationType === 'group' ? '03.' : '02.'}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Acting Performance Details
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField
                      id="reg-perf-title"
                      name="performanceTitle"
                      label="Performance Title"
                      required
                      icon={<Theater className="h-4 w-4" aria-hidden="true" />}
                      value={values.performanceTitle}
                      onChange={(v) => updateField('performanceTitle', v)}
                      error={errors.performanceTitle}
                      placeholder="Title of your skit or act"
                    />
                    <div className="space-y-1.5">
                      <label
                        htmlFor="reg-perf-type"
                        className="block text-xs font-semibold text-[var(--text-primary)]"
                      >
                        Performance Type <span className="text-[var(--status-error)]">*</span>
                      </label>
                      <select
                        id="reg-perf-type"
                        name="performanceType"
                        value={values.performanceType}
                        onChange={(e) => updateField('performanceType', e.target.value)}
                        aria-invalid={Boolean(errors.performanceType)}
                        className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                      >
                        {EVENT_CONFIG.formOptions.actingTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      {errors.performanceType && <FieldError message={errors.performanceType} />}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="reg-acting-description"
                      className="block text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Short Performance Description{' '}
                      <span className="text-[var(--status-error)]">*</span>
                    </label>
                    <textarea
                      id="reg-acting-description"
                      name="performanceDescription"
                      rows={3}
                      value={values.performanceDescription}
                      onChange={(e) => updateField('performanceDescription', e.target.value)}
                      aria-invalid={Boolean(errors.performanceDescription)}
                      aria-describedby={
                        errors.performanceDescription ? 'reg-acting-description-error' : undefined
                      }
                      placeholder="Briefly describe the plot, theme, or prop needs."
                      className={`w-full rounded-xl border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 ${
                        errors.performanceDescription
                          ? 'border-[var(--status-error)]'
                          : 'border-[var(--border-strong)]'
                      }`}
                    />
                    {errors.performanceDescription && (
                      <FieldError
                        id="reg-acting-description-error"
                        message={errors.performanceDescription}
                      />
                    )}
                  </div>
                </section>
              )}
            </form>
          )}
        </div>

        {/* Pinned Footer Actions when filling the form */}
        {!submittedPayload && (
          <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-8 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] px-5 py-2 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="activity-registration-form"
              disabled={submitting}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-2 text-sm font-semibold text-[var(--accent-on-primary)] transition-all hover:bg-[var(--accent-primary-hover)] hover:-translate-y-0.5 disabled:opacity-70 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Submit {activity.title} Registration</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface FormFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  type?: 'text' | 'email' | 'tel' | 'number';
  placeholder?: string;
  autoComplete?: string;
  icon?: React.ReactNode;
}

function FormField({
  id,
  name,
  label,
  value,
  onChange,
  error,
  required,
  type = 'text',
  placeholder,
  autoComplete,
  icon,
}: FormFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[var(--text-primary)]">
        {label} {required && <span className="text-[var(--status-error)]">*</span>}
      </label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
            {icon}
          </span>
        )}
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`min-h-[44px] w-full rounded-xl border bg-[var(--bg-surface)] py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20 transition-colors ${
            icon ? 'pl-10 pr-3.5' : 'px-3.5'
          } ${error ? 'border-[var(--status-error)]' : 'border-[var(--border-strong)]'}`}
        />
      </div>
      {error && <FieldError id={errorId} message={error} />}
    </div>
  );
}

function FieldError({ id, message }: { id?: string; message: string }) {
  return (
    <p
      id={id}
      className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-error)]"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
