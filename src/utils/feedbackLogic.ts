export type FeedbackType = 'website' | 'event' | 'both';

export type CategoryRatingKey = 'websiteDesign' | 'activities' | 'eventOrganisation';

export interface FeedbackCategoryRatings {
  websiteDesign: number | null;
  activities: number | null;
  eventOrganisation: number | null;
}

export interface FeedbackFormInput {
  feedbackType: FeedbackType;
  overallRating: number | null;
  categoryRatings: FeedbackCategoryRatings;
  comment: string;
  name: string;
}

export interface SanitizedFeedbackPayload {
  feedbackType: FeedbackType;
  overallRating: number;
  categoryRatings: FeedbackCategoryRatings;
  comment: string;
  name: string;
}

export interface FeedbackRecord extends SanitizedFeedbackPayload {
  id: string;
  createdAt: Date | null;
  createdAtIso: string;
}

/**
 * Schema limits mirrored verbatim from firebase-blueprint.json & firestore.rules.
 */
export const FEEDBACK_LIMITS = {
  COMMENT_MAX_LENGTH: 1000,
  NAME_MAX_LENGTH: 80,
  MIN_STAR: 1,
  MAX_STAR: 5,
  COOLDOWN_MS: 5 * 60 * 1000, // 5 minutes client-side browser cooldown
} as const;

export const FEEDBACK_COOLDOWN_STORAGE_KEY = 'utkarsh_feedback_last_submitted_at';

export const FEEDBACK_TYPE_OPTIONS: readonly {
  id: FeedbackType;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'website', label: 'Website Experience', shortLabel: 'Website' },
  { id: 'event', label: 'Event Experience', shortLabel: 'Event' },
  { id: 'both', label: 'Both', shortLabel: 'Both' },
];

export const RATING_DESCRIPTIONS: Record<number, string> = {
  1: 'Needs improvement',
  2: 'Fair',
  3: 'Good',
  4: 'Very good',
  5: 'Excellent',
};

export const CATEGORY_RATING_DEFINITIONS: readonly {
  key: CategoryRatingKey;
  label: string;
  relevantTypes: readonly FeedbackType[];
}[] = [
  {
    key: 'websiteDesign',
    label: 'Website Design & Navigation',
    relevantTypes: ['website', 'both'],
  },
  {
    key: 'activities',
    label: 'Activities',
    relevantTypes: ['event', 'both'],
  },
  {
    key: 'eventOrganisation',
    label: 'Event Organisation',
    relevantTypes: ['event', 'both'],
  },
];

export function getFeedbackTypeLabel(type: FeedbackType): string {
  const match = FEEDBACK_TYPE_OPTIONS.find((opt) => opt.id === type);
  return match ? match.label : 'Website Experience';
}

export function getRatingDescription(rating: number | null): string {
  if (rating === null) return '';
  return RATING_DESCRIPTIONS[rating] ?? '';
}

export function getRelevantCategories(feedbackType: FeedbackType): readonly {
  key: CategoryRatingKey;
  label: string;
  relevantTypes: readonly FeedbackType[];
}[] {
  return CATEGORY_RATING_DEFINITIONS.filter((cat) =>
    cat.relevantTypes.includes(feedbackType)
  );
}

function isValidStarInt(val: unknown): val is number {
  return (
    typeof val === 'number' &&
    Number.isInteger(val) &&
    val >= FEEDBACK_LIMITS.MIN_STAR &&
    val <= FEEDBACK_LIMITS.MAX_STAR
  );
}

function normalizeOptionalStar(val: number | null | undefined): number | null {
  return isValidStarInt(val) ? val : null;
}

function clampTrimmed(value: string, maxLength: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

export interface FeedbackValidationResult {
  valid: boolean;
  error?: string;
  payload?: SanitizedFeedbackPayload;
}

/**
 * Validates and normalizes user feedback into a strict blueprint-compliant payload.
 * Irrelevant category ratings for the selected feedbackType are explicitly nulled
 * to guarantee full synchronicity with Firestore Security Rules.
 */
export function validateAndBuildFeedbackPayload(
  input: FeedbackFormInput
): FeedbackValidationResult {
  if (!['website', 'event', 'both'].includes(input.feedbackType)) {
    return { valid: false, error: 'Please choose a valid feedback type.' };
  }

  if (!isValidStarInt(input.overallRating)) {
    return {
      valid: false,
      error: 'Please select an overall star rating (1 to 5 stars) before submitting.',
    };
  }

  const trimmedComment = input.comment.trim();
  if (trimmedComment.length > FEEDBACK_LIMITS.COMMENT_MAX_LENGTH) {
    return {
      valid: false,
      error: `Written feedback must be ${FEEDBACK_LIMITS.COMMENT_MAX_LENGTH} characters or fewer.`,
    };
  }

  const trimmedName = input.name.trim();
  if (trimmedName.length > FEEDBACK_LIMITS.NAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `Name must be ${FEEDBACK_LIMITS.NAME_MAX_LENGTH} characters or fewer.`,
    };
  }

  const categoryRatings: FeedbackCategoryRatings = {
    websiteDesign:
      input.feedbackType === 'website' || input.feedbackType === 'both'
        ? normalizeOptionalStar(input.categoryRatings.websiteDesign)
        : null,
    activities:
      input.feedbackType === 'event' || input.feedbackType === 'both'
        ? normalizeOptionalStar(input.categoryRatings.activities)
        : null,
    eventOrganisation:
      input.feedbackType === 'event' || input.feedbackType === 'both'
        ? normalizeOptionalStar(input.categoryRatings.eventOrganisation)
        : null,
  };

  return {
    valid: true,
    payload: {
      feedbackType: input.feedbackType,
      overallRating: input.overallRating,
      categoryRatings,
      comment: clampTrimmed(trimmedComment, FEEDBACK_LIMITS.COMMENT_MAX_LENGTH),
      name: clampTrimmed(trimmedName, FEEDBACK_LIMITS.NAME_MAX_LENGTH),
    },
  };
}

// ============================================================================
// Client-Side 5-Minute Browser Cooldown Helpers (Honest Lightweight Guard)
// ============================================================================

export function computeCooldownRemainingMs(
  lastSubmittedAtMs: number | null,
  nowMs: number = Date.now(),
  cooldownMs: number = FEEDBACK_LIMITS.COOLDOWN_MS
): number {
  if (lastSubmittedAtMs === null || !Number.isFinite(lastSubmittedAtMs)) return 0;
  const elapsed = nowMs - lastSubmittedAtMs;
  if (elapsed < 0) return 0; // Guard against backwards clock jumps
  return Math.max(0, cooldownMs - elapsed);
}

export function readFeedbackCooldownTimestamp(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(FEEDBACK_COOLDOWN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function recordFeedbackSubmissionTimestamp(timestampMs: number = Date.now()): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(FEEDBACK_COOLDOWN_STORAGE_KEY, String(timestampMs));
  } catch {
    // Ignore storage quota or private-mode restrictions cleanly
  }
}

export function formatRemainingCooldown(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) {
    return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
  }
  return `${seconds}s`;
}

// ============================================================================
// Organiser Analytics Helpers
// ============================================================================

export interface CategoryAverageSummary {
  key: CategoryRatingKey;
  label: string;
  average: number | null;
  count: number;
}

export interface FeedbackAnalytics {
  totalResponses: number;
  averageOverallRating: number | null;
  fiveStarCount: number;
  fiveStarSharePercent: number;
  writtenCommentsCount: number;
  byType: Record<FeedbackType, number>;
  starDistribution: { star: number; count: number; percent: number }[];
  categoryAverages: CategoryAverageSummary[];
}

export function computeFeedbackAnalytics(records: readonly FeedbackRecord[]): FeedbackAnalytics {
  const totalResponses = records.length;
  const byType: Record<FeedbackType, number> = { website: 0, event: 0, both: 0 };
  const starCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  let overallSum = 0;
  let writtenCommentsCount = 0;

  const categoryTotals: Record<CategoryRatingKey, { sum: number; count: number }> = {
    websiteDesign: { sum: 0, count: 0 },
    activities: { sum: 0, count: 0 },
    eventOrganisation: { sum: 0, count: 0 },
  };

  for (const item of records) {
    if (item.feedbackType === 'website' || item.feedbackType === 'event' || item.feedbackType === 'both') {
      byType[item.feedbackType] += 1;
    }

    const star = Math.min(5, Math.max(1, Math.round(item.overallRating)));
    starCounts[star] += 1;
    overallSum += star;

    if (item.comment.trim().length > 0) {
      writtenCommentsCount += 1;
    }

    for (const def of CATEGORY_RATING_DEFINITIONS) {
      const val = item.categoryRatings[def.key];
      if (isValidStarInt(val)) {
        categoryTotals[def.key].sum += val;
        categoryTotals[def.key].count += 1;
      }
    }
  }

  const averageOverallRating =
    totalResponses > 0 ? Number((overallSum / totalResponses).toFixed(2)) : null;

  const fiveStarCount = starCounts[5];
  const fiveStarSharePercent =
    totalResponses > 0 ? Math.round((fiveStarCount / totalResponses) * 100) : 0;

  const starDistribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: starCounts[star],
    percent: totalResponses > 0 ? Math.round((starCounts[star] / totalResponses) * 100) : 0,
  }));

  const categoryAverages: CategoryAverageSummary[] = CATEGORY_RATING_DEFINITIONS.map((def) => {
    const bucket = categoryTotals[def.key];
    return {
      key: def.key,
      label: def.label,
      average: bucket.count > 0 ? Number((bucket.sum / bucket.count).toFixed(2)) : null,
      count: bucket.count,
    };
  });

  return {
    totalResponses,
    averageOverallRating,
    fiveStarCount,
    fiveStarSharePercent,
    writtenCommentsCount,
    byType,
    starDistribution,
    categoryAverages,
  };
}
