import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { ActivityId } from '../config/eventConfig';
import {
  auth,
  db,
  getFirebaseProjectMetadata,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  computeCanonicalParticipantCount,
  normalizeNonLeaderTeamMembers,
  type ParticipationType,
  type RegistrationFormValues,
  type TeamMemberEntry,
} from '../utils/registrationValidation';

export interface RegistrationRecord {
  registrationId: string;
  activity: ActivityId;
  participationType: ParticipationType;
  studentName: string;
  contactNumber: string;
  email: string;
  teamName: string;
  teamLeaderName: string;
  teamLeaderEmail: string;
  teamMembers: TeamMemberEntry[];
  participantCount: number;
  songName: string;
  songLanguage: string;
  performanceTitle: string;
  performanceType: string;
  performanceDescription: string;
  requiresSeparateAudioSubmission: boolean;
  submittedAt: Date | null;
  submittedAtIso: string;
}

export interface SheetsSyncConfig {
  spreadsheetId: string;
  spreadsheetUrl: string;
  driveFolderId: string;
  lastSyncedAtIso: string | null;
  lastSyncSummary: string;
  updatedBy: string;
}

const ACTIVITY_CODE: Record<ActivityId, 'SIN' | 'DAN' | 'ACT'> = {
  singing: 'SIN',
  dance: 'DAN',
  acting: 'ACT',
};

export function formatSequentialRegistrationId(
  activity: ActivityId,
  sequenceNumber: number
): string {
  const padded =
    sequenceNumber < 10000
      ? String(sequenceNumber).padStart(4, '0')
      : String(sequenceNumber);
  return `FP26-${ACTIVITY_CODE[activity]}-${padded}`;
}

function clampString(value: string, maxLength: number): string {
  const trimmed = value.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

function parseTimestamp(raw: unknown): Date | null {
  if (raw instanceof Timestamp) return raw.toDate();
  if (raw instanceof Date) return raw;
  if (typeof raw === 'string' && raw.length > 0) {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function mapDocToRegistration(docId: string, data: Record<string, unknown>): RegistrationRecord {
  const submittedAt = parseTimestamp(data.submittedAt);
  const rawMembers = Array.isArray(data.teamMembers) ? data.teamMembers : [];
  const teamMembers: TeamMemberEntry[] = rawMembers
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .map((m) => ({
      name: typeof m.name === 'string' ? m.name : '',
      email: typeof m.email === 'string' ? m.email : '',
    }))
    .filter((m) => m.name.length > 0 || m.email.length > 0);

  const participationType: ParticipationType =
    data.participationType === 'group' ? 'group' : 'solo';
  const teamLeaderEmail =
    typeof data.teamLeaderEmail === 'string' ? data.teamLeaderEmail : '';

  const canonicalCount = computeCanonicalParticipantCount(
    participationType,
    teamMembers,
    teamLeaderEmail
  );

  return {
    registrationId:
      typeof data.registrationId === 'string' && data.registrationId.length > 0
        ? data.registrationId
        : docId,
    activity:
      data.activity === 'dance' || data.activity === 'acting' ? data.activity : 'singing',
    participationType,
    studentName: typeof data.studentName === 'string' ? data.studentName : '',
    contactNumber: typeof data.contactNumber === 'string' ? data.contactNumber : '',
    email: typeof data.email === 'string' ? data.email : '',
    teamName: typeof data.teamName === 'string' ? data.teamName : '',
    teamLeaderName: typeof data.teamLeaderName === 'string' ? data.teamLeaderName : '',
    teamLeaderEmail,
    teamMembers,
    participantCount:
      typeof data.participantCount === 'number' && data.participantCount >= 1
        ? data.participantCount
        : canonicalCount,
    songName: typeof data.songName === 'string' ? data.songName : '',
    songLanguage: typeof data.songLanguage === 'string' ? data.songLanguage : '',
    performanceTitle: typeof data.performanceTitle === 'string' ? data.performanceTitle : '',
    performanceType: typeof data.performanceType === 'string' ? data.performanceType : '',
    performanceDescription:
      typeof data.performanceDescription === 'string' ? data.performanceDescription : '',
    requiresSeparateAudioSubmission: Boolean(data.requiresSeparateAudioSubmission),
    submittedAt,
    submittedAtIso: submittedAt ? submittedAt.toISOString() : '',
  };
}

export function formatFriendlyFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes("Free daily read units per project")) {
    const { projectId, databaseId } = getFirebaseProjectMetadata();
    return `Firestore daily free-tier read quota exceeded. It resets tomorrow, or you can view database quota at https://console.firebase.google.com/project/${projectId}/firestore/databases/${databaseId}/data?openUpgradeDialog=true`;
  }
  if (raw.toLowerCase().includes('quota exceeded') || raw.includes('resource-exhausted')) {
    return 'Database daily free-tier quota has been reached. Quota resets the next day.';
  }
  if (raw.toLowerCase().includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Submission could not be accepted by server validation rules. Please double-check your entries and try again.';
  }
  if (raw.toLowerCase().includes('offline') || raw.toLowerCase().includes('unavailable')) {
    return 'Unable to reach the registration server right now. Please check your internet connection and try again.';
  }
  return 'Could not save your registration right now. Please try again in a moment.';
}

/**
 * Atomically reserves the next sequential Registration ID (FP26-SIN-0001, etc.)
 * and creates the validated registration document with a server-enforced timestamp.
 */
export async function submitRegistrationToFirestore(
  activity: ActivityId,
  values: RegistrationFormValues
): Promise<RegistrationRecord> {
  const isGroup = values.participationType === 'group';
  const resolvedLanguage =
    values.songLanguage === 'Other'
      ? clampString(values.customSongLanguage, 80)
      : clampString(values.songLanguage, 80);

  const teamLeaderEmail = isGroup
    ? clampString(values.teamLeaderEmail, 160).toLowerCase()
    : '';
  const cleanedMembers = isGroup
    ? normalizeNonLeaderTeamMembers(values.teamMembers, teamLeaderEmail)
        .slice(0, 25)
        .map((m) => ({
          name: clampString(m.name, 120),
          email: clampString(m.email, 160),
        }))
    : [];

  const participantCount = computeCanonicalParticipantCount(
    values.participationType,
    cleanedMembers,
    teamLeaderEmail
  );

  const primaryName = clampString(
    isGroup ? values.teamLeaderName : values.studentName,
    120
  );
  const primaryEmail = clampString(
    isGroup ? values.teamLeaderEmail : values.email,
    160
  ).toLowerCase();
  const contactNumber = clampString(values.contactNumber, 20);

  const counterRef = doc(db, 'counters', activity);
  let assignedRegistrationId = '';

  try {
    assignedRegistrationId = await runTransaction(db, async (tx) => {
      const counterSnap = await tx.get(counterRef);
      const currentLast =
        counterSnap.exists() && typeof counterSnap.data().lastNumber === 'number'
          ? counterSnap.data().lastNumber
          : 0;
      const nextNumber = currentLast + 1;
      const regId = formatSequentialRegistrationId(activity, nextNumber);
      const regRef = doc(db, 'registrations', regId);

      // Reserve counter strictly by +1 in the same atomic transaction
      tx.set(counterRef, {
        lastNumber: nextNumber,
        updatedAt: serverTimestamp(),
      });

      // Exact 18-key blueprint-compliant registration document
      tx.set(regRef, {
        registrationId: regId,
        activity,
        participationType: values.participationType,
        studentName: primaryName,
        contactNumber,
        email: primaryEmail,
        teamName: isGroup ? clampString(values.teamName, 120) : '',
        teamLeaderName: isGroup ? clampString(values.teamLeaderName, 120) : '',
        teamLeaderEmail,
        teamMembers: cleanedMembers,
        participantCount,
        songName:
          activity === 'singing' || activity === 'dance'
            ? clampString(values.songName, 160)
            : '',
        songLanguage:
          activity === 'singing' || activity === 'dance' ? resolvedLanguage : '',
        performanceTitle:
          activity === 'acting' ? clampString(values.performanceTitle, 160) : '',
        performanceType:
          activity === 'acting' ? clampString(values.performanceType, 80) : '',
        performanceDescription: clampString(values.performanceDescription, 1000),
        requiresSeparateAudioSubmission: activity === 'singing' || activity === 'dance',
        submittedAt: serverTimestamp(),
      });

      return regId;
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      assignedRegistrationId ? `registrations/${assignedRegistrationId}` : `counters/${activity}`
    );
  }

  const now = new Date();
  return {
    registrationId: assignedRegistrationId,
    activity,
    participationType: values.participationType,
    studentName: primaryName,
    contactNumber,
    email: primaryEmail,
    teamName: isGroup ? clampString(values.teamName, 120) : '',
    teamLeaderName: isGroup ? clampString(values.teamLeaderName, 120) : '',
    teamLeaderEmail,
    teamMembers: cleanedMembers,
    participantCount,
    songName:
      activity === 'singing' || activity === 'dance'
        ? clampString(values.songName, 160)
        : '',
    songLanguage:
      activity === 'singing' || activity === 'dance' ? resolvedLanguage : '',
    performanceTitle:
      activity === 'acting' ? clampString(values.performanceTitle, 160) : '',
    performanceType:
      activity === 'acting' ? clampString(values.performanceType, 80) : '',
    performanceDescription: clampString(values.performanceDescription, 1000),
    requiresSeparateAudioSubmission: activity === 'singing' || activity === 'dance',
    submittedAt: now,
    submittedAtIso: now.toISOString(),
  };
}

/**
 * Verifies admin authorization strictly against Firestore server-side Security Rules
 * (never relies on frontend email string comparisons).
 */
export async function verifyServerAdminAccess(): Promise<boolean> {
  if (!auth.currentUser) return false;
  try {
    const probeQuery = query(collection(db, 'registrations'), limit(1));
    await getDocs(probeQuery);
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (
      msg.includes('permission-denied') ||
      msg.includes('Missing or insufficient permissions')
    ) {
      return false;
    }
    throw error;
  }
}

export function subscribeToRegistrations(
  onData: (records: RegistrationRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const registrationsQuery = query(
    collection(db, 'registrations'),
    orderBy('submittedAt', 'desc')
  );

  return onSnapshot(
    registrationsQuery,
    (snapshot) => {
      const records = snapshot.docs.map((docSnap) =>
        mapDocToRegistration(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'registrations');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function deleteRegistrationRecord(registrationId: string): Promise<void> {
  const path = `registrations/${registrationId}`;
  try {
    await deleteDoc(doc(db, 'registrations', registrationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadSheetsConfig(): Promise<SheetsSyncConfig | null> {
  const path = 'settings/sheetsConfig';
  try {
    const snap = await getDoc(doc(db, 'settings', 'sheetsConfig'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const lastSynced = parseTimestamp(data.lastSyncedAt);
    return {
      spreadsheetId: typeof data.spreadsheetId === 'string' ? data.spreadsheetId : '',
      spreadsheetUrl: typeof data.spreadsheetUrl === 'string' ? data.spreadsheetUrl : '',
      driveFolderId: typeof data.driveFolderId === 'string' ? data.driveFolderId : '',
      lastSyncedAtIso: lastSynced ? lastSynced.toISOString() : null,
      lastSyncSummary: typeof data.lastSyncSummary === 'string' ? data.lastSyncSummary : '',
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : '',
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSheetsConfig(config: {
  spreadsheetId: string;
  spreadsheetUrl: string;
  driveFolderId: string;
  lastSyncSummary: string;
}): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Organiser sign-in required to save spreadsheet configuration.');
  }
  const path = 'settings/sheetsConfig';
  try {
    await setDoc(doc(db, 'settings', 'sheetsConfig'), {
      spreadsheetId: clampString(config.spreadsheetId, 128),
      spreadsheetUrl: clampString(config.spreadsheetUrl, 512),
      driveFolderId: clampString(config.driveFolderId, 128),
      lastSyncedAt: serverTimestamp(),
      lastSyncSummary: clampString(config.lastSyncSummary, 300),
      updatedBy: auth.currentUser.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
