import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  db,
  getFirebaseProjectMetadata,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  validateAndBuildFeedbackPayload,
  type FeedbackCategoryRatings,
  type FeedbackFormInput,
  type FeedbackRecord,
  type FeedbackType,
} from '../utils/feedbackLogic';

const FEEDBACK_COLLECTION = 'utkarsh_feedback';

function parseTimestamp(raw: unknown): Date | null {
  if (raw instanceof Timestamp) return raw.toDate();
  if (raw instanceof Date) return raw;
  if (typeof raw === 'string' && raw.length > 0) {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function parseOptionalStar(raw: unknown): number | null {
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 1 && raw <= 5
    ? raw
    : null;
}

function mapDocToFeedback(docId: string, data: Record<string, unknown>): FeedbackRecord {
  const createdAt = parseTimestamp(data.createdAt);
  const rawType = data.feedbackType;
  const feedbackType: FeedbackType =
    rawType === 'event' || rawType === 'both' ? rawType : 'website';

  const rawCategories =
    data.categoryRatings && typeof data.categoryRatings === 'object'
      ? (data.categoryRatings as Record<string, unknown>)
      : {};

  const categoryRatings: FeedbackCategoryRatings = {
    websiteDesign: parseOptionalStar(rawCategories.websiteDesign),
    activities: parseOptionalStar(rawCategories.activities),
    eventOrganisation: parseOptionalStar(rawCategories.eventOrganisation),
  };

  const overallRating =
    typeof data.overallRating === 'number' &&
    Number.isInteger(data.overallRating) &&
    data.overallRating >= 1 &&
    data.overallRating <= 5
      ? data.overallRating
      : 5;

  return {
    id: docId,
    feedbackType,
    overallRating,
    categoryRatings,
    comment: typeof data.comment === 'string' ? data.comment : '',
    name: typeof data.name === 'string' ? data.name : '',
    createdAt,
    createdAtIso: createdAt ? createdAt.toISOString() : '',
  };
}

export function formatFriendlyFeedbackError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes('Free daily read units per project')) {
    const { projectId, databaseId } = getFirebaseProjectMetadata();
    return `Firestore daily free-tier read quota exceeded. It resets tomorrow, or you can view database quota at https://console.firebase.google.com/project/${projectId}/firestore/databases/${databaseId}/data?openUpgradeDialog=true`;
  }
  if (raw.toLowerCase().includes('quota exceeded') || raw.includes('resource-exhausted')) {
    return 'Daily database quota has been reached. Please try again tomorrow.';
  }
  if (
    raw.toLowerCase().includes('permission-denied') ||
    raw.includes('Missing or insufficient permissions')
  ) {
    return 'Your feedback could not be saved right now. Please check your rating and try again.';
  }
  if (raw.toLowerCase().includes('offline') || raw.toLowerCase().includes('unavailable')) {
    return 'Unable to reach the server right now. Please check your internet connection and try again.';
  }
  return 'Could not submit your feedback right now. Please try again in a moment.';
}

/**
 * Validates and submits visitor feedback to the dedicated /utkarsh_feedback collection
 * using a server-enforced timestamp. Resolves only after Firestore confirms the write.
 */
export async function submitFeedbackToFirestore(
  input: FeedbackFormInput
): Promise<{ id: string }> {
  const validation = validateAndBuildFeedbackPayload(input);
  if (!validation.valid || !validation.payload) {
    throw new Error(validation.error ?? 'Please select an overall rating before submitting.');
  }

  try {
    const docRef = await addDoc(collection(db, FEEDBACK_COLLECTION), {
      feedbackType: validation.payload.feedbackType,
      overallRating: validation.payload.overallRating,
      categoryRatings: validation.payload.categoryRatings,
      comment: validation.payload.comment,
      name: validation.payload.name,
      createdAt: serverTimestamp(),
    });
    return { id: docRef.id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, FEEDBACK_COLLECTION);
  }
}

/**
 * Real-time subscription to /utkarsh_feedback ordered newest-first.
 * Must ONLY be called after server-verified organiser admin authorization.
 */
export function subscribeToFeedback(
  onData: (records: FeedbackRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const feedbackQuery = query(
    collection(db, FEEDBACK_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    feedbackQuery,
    (snapshot) => {
      const records = snapshot.docs.map((docSnap) =>
        mapDocToFeedback(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, FEEDBACK_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
