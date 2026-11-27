import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Music2,
  Plus,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { EVENT_CONFIG, type ActivityConfig } from '../config/eventConfig';
import {
  buildRegistrationPayload,
  createInitialFormValues,
  validateRegistrationForm,
  type ParticipationType,
  type PreparedRegistrationPayload,
  type RegistrationFormErrors,
  type RegistrationFormValues,
} from '../utils/registrationValidation';
import {
  addMemberField,
  formatFileSize,
  removeMemberAt,
  updateMemberAt,
} from '../utils/teamAndContactLogic';
import { deletePersistedFile, persistUploadedFiles } from '../utils/storage';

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
  const [uploading, setUploading] = useState(false);
  const [submittedPayload, setSubmittedPayload] = useState<PreparedRegistrationPayload | null>(
    null
  );

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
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
      setValues({
        studentName: initialEntry.studentName,
        department: initialEntry.department,
        contactNumber: initialEntry.contactNumber,
        email: initialEntry.email,
        participationType: initialEntry.participationType,
        soloStageNote: initialEntry.soloStageNote ?? '',
        teamName: initialEntry.teamName ?? '',
        teamLeaderName: initialEntry.teamLeaderName ?? '',
        teamMembers:
          initialEntry.teamMembers && initialEntry.teamMembers.length >= 2
            ? [...initialEntry.teamMembers]
            : initialEntry.teamMembers && initialEntry.teamMembers.length === 1
              ? [initialEntry.teamMembers[0], '']
              : ['', ''],
        files: initialEntry.files ? [...initialEntry.files] : [],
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
    if (nextType === 'solo') {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated.teamName;
        delete updated.teamLeaderName;
        delete updated.teamMembers;
        return updated;
      });
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files ? Array.from(event.target.files) : [];
    if (selectedFiles.length === 0) return;

    setUploading(true);
    try {
      const metas = await persistUploadedFiles(selectedFiles);
      setValues((prev) => ({ ...prev, files: [...prev.files, ...metas] }));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveFile = async (fileId: string) => {
    await deletePersistedFile(fileId);
    setValues((prev) => ({
      ...prev,
      files: prev.files.filter((f) => f.id !== fileId),
    }));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateRegistrationForm(activity.id, values);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorField = Object.keys(validationErrors)[0];
      const targetEl = dialogRef.current?.querySelector<HTMLElement>(
        `[name="${firstErrorField}"]`
      );
      targetEl?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);

    window.setTimeout(() => {
      const built = buildRegistrationPayload(activity.id, values);
      const payload: PreparedRegistrationPayload = initialEntry
        ? { ...built, submissionId: initialEntry.submissionId }
        : built;
      setSubmitting(false);
      setSubmittedPayload(payload);
      onSubmitted(payload);
    }, 350);
  };

  const errorCount = Object.keys(errors).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="presentation">
      <div
        className="absolute inset-0 bg-black/75"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-dialog-title"
        className="relative z-10 w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-8 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <p className="text-xs font-medium text-[var(--accent-primary)]">
              {EVENT_CONFIG.brand.name} · {EVENT_CONFIG.brand.programme}
            </p>
            <h2
              id="registration-dialog-title"
              className="mt-1 font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]"
            >
              {activity.title} Registration
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {EVENT_CONFIG.details.date} · {EVENT_CONFIG.details.time}
            </p>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Close ${activity.title} registration form`}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {submittedPayload ? (
          <div className="mt-6 space-y-6" role="status" aria-live="polite">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--status-success-bg)] p-6">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-6 w-6 shrink-0 text-[var(--status-success)]"
                  aria-hidden="true"
                />
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    Registration Saved
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    Thank you,{' '}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {submittedPayload.studentName}
                    </span>
                    . Your{' '}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {activity.title} ({submittedPayload.participationType === 'solo' ? 'Solo' : 'Group'})
                    </span>{' '}
                    registration has been saved.
                  </p>
                  <p className="font-mono-tabular text-xs text-[var(--text-muted)] pt-1">
                    Reference: {submittedPayload.submissionId}
                  </p>
                </div>
              </div>
            </div>

            {submittedPayload.requiresSeparateAudioSubmission && activity.audioReminderText && (
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--accent-cyan-soft)] p-4">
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

            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[var(--text-muted)]">Programme / Batch</dt>
                <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                  {submittedPayload.department}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-muted)]">Contact</dt>
                <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                  {submittedPayload.contactNumber} · {submittedPayload.email}
                </dd>
              </div>
              {submittedPayload.participationType === 'group' && (
                <>
                  <div>
                    <dt className="text-[var(--text-muted)]">Team Name</dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                      {submittedPayload.teamName} ({submittedPayload.participantCount} members)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[var(--text-muted)]">Team Leader</dt>
                    <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                      {submittedPayload.teamLeaderName}
                    </dd>
                  </div>
                </>
              )}
              {submittedPayload.songName && (
                <div>
                  <dt className="text-[var(--text-muted)]">Song &amp; Language</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {submittedPayload.songName} ({submittedPayload.songLanguage})
                  </dd>
                </div>
              )}
              {submittedPayload.performanceTitle && (
                <div>
                  <dt className="text-[var(--text-muted)]">Performance</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {submittedPayload.performanceTitle} · {submittedPayload.performanceType}
                  </dd>
                </div>
              )}
              {submittedPayload.files && submittedPayload.files.length > 0 && (
                <div className="sm:col-span-2">
                  <dt className="text-[var(--text-muted)]">Uploaded Files</dt>
                  <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                    {submittedPayload.files.map((f) => f.name).join(', ')}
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
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
              >
                Submit Another Entry
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-sm font-semibold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-6">
            {errorCount > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--status-error)]/30 bg-[var(--status-error-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-error)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Please review the {errorCount} highlighted {errorCount === 1 ? 'field' : 'fields'} below before submitting.
                </span>
              </div>
            )}

            <fieldset className="space-y-2.5">
              <legend className="text-sm font-semibold text-[var(--text-primary)]">
                Participation Type <span className="text-[var(--status-error)]">*</span>
              </legend>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  role="radio"
                  aria-checked={values.participationType === 'solo'}
                  onClick={() => handleParticipationChange('solo')}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    values.participationType === 'solo'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>Solo</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={values.participationType === 'group'}
                  onClick={() => handleParticipationChange('group')}
                  className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    values.participationType === 'group'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  <span>Group</span>
                </button>
              </div>
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="reg-student-name"
                name="studentName"
                label="Student Name"
                required
                value={values.studentName}
                onChange={(v) => updateField('studentName', v)}
                error={errors.studentName}
                placeholder="Your full name"
                autoComplete="name"
              />
              <FormField
                id="reg-department"
                name="department"
                label="Programme / Batch"
                required
                value={values.department}
                onChange={(v) => updateField('department', v)}
                error={errors.department}
                placeholder="M.A. Education Technology (2026–2028)"
              />
              <FormField
                id="reg-contact"
                name="contactNumber"
                label="Mobile Number"
                type="tel"
                required
                value={values.contactNumber}
                onChange={(v) => updateField('contactNumber', v)}
                error={errors.contactNumber}
                placeholder="10-digit mobile number"
                autoComplete="tel"
              />
              <FormField
                id="reg-email"
                name="email"
                label="Email Address"
                type="email"
                required
                value={values.email}
                onChange={(v) => updateField('email', v)}
                error={errors.email}
                placeholder="Enter email address"
                autoComplete="email"
              />
            </div>

            {values.participationType === 'solo' ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Solo Participation Details
                </p>
                <FormField
                  id="reg-solo-note"
                  name="soloStageNote"
                  label="Stage / Accompaniment Note (Optional)"
                  value={values.soloStageNote}
                  onChange={(v) => updateField('soloStageNote', v)}
                  placeholder="Any microphone, lighting, or accompaniment preference"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4 space-y-4">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Group Participation Details
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="reg-team-name"
                    name="teamName"
                    label="Team Name"
                    required
                    value={values.teamName}
                    onChange={(v) => updateField('teamName', v)}
                    error={errors.teamName}
                    placeholder="Enter team name"
                  />
                  <FormField
                    id="reg-team-leader"
                    name="teamLeaderName"
                    label="Team Leader Name"
                    required
                    value={values.teamLeaderName}
                    onChange={(v) => updateField('teamLeaderName', v)}
                    error={errors.teamLeaderName}
                    placeholder="Enter team leader name"
                  />
                </div>

                {/* Dynamic Team Member Fields */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Team Members <span className="text-[var(--status-error)]">*</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setValues((prev) => ({
                          ...prev,
                          teamMembers: addMemberField(prev.teamMembers),
                        }))
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Add Member</span>
                    </button>
                  </div>

                  {values.teamMembers.map((member, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <label htmlFor={`reg-member-${index}`} className="sr-only">
                        Team Member {index + 1}
                      </label>
                      <input
                        id={`reg-member-${index}`}
                        name={`teamMember_${index + 1}`}
                        type="text"
                        value={member}
                        onChange={(e) => {
                          setValues((prev) => ({
                            ...prev,
                            teamMembers: updateMemberAt(prev.teamMembers, index, e.target.value),
                          }));
                          if (errors.teamMembers) {
                            setErrors((prev) => ({ ...prev, teamMembers: undefined }));
                          }
                        }}
                        placeholder={`Team Member ${index + 1}`}
                        className="min-h-[44px] flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setValues((prev) => ({
                            ...prev,
                            teamMembers: removeMemberAt(prev.teamMembers, index),
                          }))
                        }
                        aria-label={`Remove Team Member ${index + 1}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--status-error)] hover:bg-[var(--status-error-bg)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                  {errors.teamMembers && <FieldError message={errors.teamMembers} />}
                </div>
              </div>
            )}

            {isMusicOrDance ? (
              <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {activity.title} Track &amp; Performance Info
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="reg-song-name"
                    name="songName"
                    label="Song Name"
                    required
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
                      Song Language / Style <span className="text-[var(--status-error)]">*</span>
                    </label>
                    <select
                      id="reg-song-language"
                      name="songLanguage"
                      value={values.songLanguage}
                      onChange={(e) => updateField('songLanguage', e.target.value)}
                      aria-invalid={Boolean(errors.songLanguage)}
                      className="min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                    >
                      {EVENT_CONFIG.formOptions.songLanguages.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                    {errors.songLanguage && <FieldError message={errors.songLanguage} />}
                  </div>
                </div>

                {values.songLanguage === 'Other' && (
                  <FormField
                    id="reg-custom-language"
                    name="customSongLanguage"
                    label="Specify Song Language or Type"
                    required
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
                    Performance Description (Optional)
                  </label>
                  <textarea
                    id="reg-description"
                    name="performanceDescription"
                    rows={3}
                    value={values.performanceDescription}
                    onChange={(e) => updateField('performanceDescription', e.target.value)}
                    placeholder="Share any brief note about your performance."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Acting Performance Details
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="reg-perf-title"
                    name="performanceTitle"
                    label="Performance Title"
                    required
                    value={values.performanceTitle}
                    onChange={(v) => updateField('performanceTitle', v)}
                    error={errors.performanceTitle}
                    placeholder="Title of your skit, monologue, or play"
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
                      className="min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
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
                    placeholder="Briefly describe the plot, genre, or basic prop requirements."
                    className={`w-full rounded-lg border bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] ${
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
              </div>
            )}

            {/* Optional File Upload */}
            <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Supporting Files (Optional)
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Attach audio tracks, scripts, or reference files if ready.
                  </p>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onChange={(e) => void handleFileSelect(e)}
                    aria-label="Upload registration files"
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
                  </button>
                </div>
              </div>

              {values.files.length > 0 && (
                <ul className="space-y-1.5">
                  {values.files.map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    >
                      <span className="flex items-center gap-2 truncate text-[var(--text-primary)]">
                        <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                        <span className="truncate">{file.name}</span>
                        <span className="font-mono-tabular text-[var(--text-muted)] shrink-0">
                          ({formatFileSize(file.size)})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleRemoveFile(file.id)}
                        aria-label={`Remove uploaded file ${file.name}`}
                        className="inline-flex items-center gap-1 text-[var(--status-error)] hover:underline shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-70 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Submit {activity.title} Registration</span>
                )}
              </button>
            </div>
          </form>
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
}: FormFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[var(--text-primary)]">
        {label} {required && <span className="text-[var(--status-error)]">*</span>}
      </label>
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
        className={`min-h-[44px] w-full rounded-lg border bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] ${
          error ? 'border-[var(--status-error)]' : 'border-[var(--border-strong)]'
        }`}
      />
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
