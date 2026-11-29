import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import {
  computeCooldownRemainingMs,
  FEEDBACK_LIMITS,
  formatRemainingCooldown,
  readFeedbackCooldownTimestamp,
  recordFeedbackSubmissionTimestamp,
  validateAndBuildFeedbackPayload,
  type FeedbackCategoryRatings,
} from '../utils/feedbackLogic';
import {
  formatFriendlyFeedbackError,
  submitFeedbackToFirestore,
} from '../services/feedbackService';
import { StarRatingInput } from './StarRatingInput';

const NULL_CATEGORY_RATINGS: FeedbackCategoryRatings = {
  websiteDesign: null,
  activities: null,
  eventOrganisation: null,
};

export function FeedbackSection() {
  const [overallRating, setOverallRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [name, setName] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [lastSubmittedAtMs, setLastSubmittedAtMs] = useState<number | null>(() =>
    readFeedbackCooldownTimestamp()
  );
  const [cooldownRemainingMs, setCooldownRemainingMs] = useState<number>(() =>
    computeCooldownRemainingMs(readFeedbackCooldownTimestamp())
  );
  const [submittedThisSession, setSubmittedThisSession] = useState(false);

  useEffect(() => {
    if (lastSubmittedAtMs === null) {
      setCooldownRemainingMs(0);
      return;
    }

    const updateRemaining = () => {
      setCooldownRemainingMs(computeCooldownRemainingMs(lastSubmittedAtMs, Date.now()));
    };

    updateRemaining();
    const timerId = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timerId);
  }, [lastSubmittedAtMs]);

  const isCoolingDown = cooldownRemainingMs > 0;
  const showThankYouState = submittedThisSession || isCoolingDown;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const activeRemaining = computeCooldownRemainingMs(readFeedbackCooldownTimestamp());
    if (activeRemaining > 0) {
      setCooldownRemainingMs(activeRemaining);
      setLastSubmittedAtMs(readFeedbackCooldownTimestamp());
      return;
    }

    setValidationError(null);
    setSubmitError(null);

    const payloadInput = {
      feedbackType: 'website' as const,
      overallRating,
      categoryRatings: NULL_CATEGORY_RATINGS,
      comment,
      name,
    };

    const validation = validateAndBuildFeedbackPayload(payloadInput);
    if (!validation.valid) {
      setValidationError(
        validation.error ?? 'Please select a star rating (1 to 5) before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedbackToFirestore(payloadInput);

      const confirmedAt = Date.now();
      recordFeedbackSubmissionTimestamp(confirmedAt);
      setLastSubmittedAtMs(confirmedAt);
      setCooldownRemainingMs(FEEDBACK_LIMITS.COOLDOWN_MS);
      setSubmittedThisSession(true);

      setOverallRating(null);
      setComment('');
      setName('');
    } catch (error) {
      setSubmitError(formatFriendlyFeedbackError(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitAnother = () => {
    if (isCoolingDown) return;
    setSubmittedThisSession(false);
    setValidationError(null);
    setSubmitError(null);
  };

  return (
    <section
      id="utkarsh-feedback"
      aria-labelledby="utkarsh-feedback-heading"
      className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8"
    >
      <div className="surface-card rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center lg:gap-8">
          {/* Compact Left Title */}
          <div className="lg:col-span-5 space-y-1.5">
            <p className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
              UTKARSH &middot; FEEDBACK
            </p>
            <h2
              id="utkarsh-feedback-heading"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]"
            >
              How was your experience?
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
              Share your experience to help us make it even better.
            </p>
          </div>

          {/* Compact Right Form / Thank-You Box */}
          <div className="lg:col-span-7">
            {showThankYouState ? (
              <div
                role="status"
                aria-live="polite"
                className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-alt)] px-5 py-4 animate-feedback-reveal"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                    <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      Thank you for being a part of UTKARSH!
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      Your feedback means a lot to us and helps make every experience even better.
                    </p>
                    {isCoolingDown && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-mono-tabular text-[var(--text-muted)] pt-1">
                        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>
                          Next response available in {formatRemainingCooldown(cooldownRemainingMs)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {!isCoolingDown && (
                  <button
                    type="button"
                    onClick={handleSubmitAnother}
                    className="inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    Rate again
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                {/* Row 1: Only the 5 Stars */}
                <div className="space-y-1">
                  <StarRatingInput
                    id="feedback-overall-rating"
                    label="Rate your experience"
                    value={overallRating}
                    onChange={(next) => {
                      setOverallRating(next);
                      if (validationError && next !== null) {
                        setValidationError(null);
                      }
                    }}
                    size="sm"
                    showDescription={false}
                    required
                    disabled={submitting}
                  />

                  {validationError && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-error)]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{validationError}</span>
                    </p>
                  )}
                </div>

                {/* Row 2: Compact Experience Textarea */}
                <div>
                  <label htmlFor="feedback-comment" className="sr-only">
                    Share your experience (optional)
                  </label>
                  <textarea
                    id="feedback-comment"
                    rows={2}
                    maxLength={FEEDBACK_LIMITS.COMMENT_MAX_LENGTH}
                    disabled={submitting}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience, suggestion, or something we could improve (optional)..."
                    className="w-full resize-none rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)]/50 px-3 py-2 text-xs sm:text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none disabled:opacity-60"
                  />
                </div>

                {/* Row 3: Optional Name + Submit Button Inline */}
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <label htmlFor="feedback-name" className="sr-only">
                      Your name (optional)
                    </label>
                    <input
                      id="feedback-name"
                      type="text"
                      maxLength={FEEDBACK_LIMITS.NAME_MAX_LENGTH}
                      disabled={submitting}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      placeholder="Your name (optional)"
                      className="min-h-[40px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-alt)]/50 px-3 py-2 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-surface)] focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs sm:text-sm font-semibold text-[var(--accent-on-primary)] whitespace-nowrap transition-colors hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <span>Submit Feedback</span>
                    )}
                  </button>
                </div>

                {submitError && (
                  <p
                    role="alert"
                    className="flex items-center gap-1.5 text-xs font-medium text-[var(--status-error)]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{submitError}</span>
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
