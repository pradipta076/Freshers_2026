import type { ActivityId } from '../config/eventConfig';
import type { UploadedFileMeta } from './teamAndContactLogic';

export type ParticipationType = 'solo' | 'group';

export interface TeamMemberEntry {
  name: string;
  email: string;
}

export interface RegistrationFormValues {
  studentName: string;
  contactNumber: string;
  email: string;
  participationType: ParticipationType;
  teamName: string;
  teamLeaderName: string;
  teamLeaderEmail: string;
  teamMembers: TeamMemberEntry[];
  songName: string;
  songLanguage: string;
  customSongLanguage: string;
  performanceTitle: string;
  performanceType: string;
  performanceDescription: string;
}

export interface TeamMemberFieldError {
  name?: string;
  email?: string;
}

export type RegistrationFormErrors = Partial<
  Record<
    | 'studentName'
    | 'contactNumber'
    | 'email'
    | 'teamName'
    | 'teamLeaderName'
    | 'teamLeaderEmail'
    | 'teamMembers'
    | 'songName'
    | 'songLanguage'
    | 'customSongLanguage'
    | 'performanceTitle'
    | 'performanceType'
    | 'performanceDescription',
    string
  >
> & {
  teamMemberErrors?: Record<number, TeamMemberFieldError>;
};

export interface PreparedRegistrationPayload {
  submissionId: string;
  submittedAtIso: string;
  activity: ActivityId;
  studentName: string;
  contactNumber: string;
  email: string;
  participationType: ParticipationType;
  teamName?: string;
  teamLeaderName?: string;
  teamLeaderEmail?: string;
  teamMembers?: TeamMemberEntry[];
  participantCount?: number;
  files?: UploadedFileMeta[];
  songName?: string;
  songLanguage?: string;
  performanceTitle?: string;
  performanceType?: string;
  performanceDescription: string;
  requiresSeparateAudioSubmission: boolean;
}

export function createEmptyMember(): TeamMemberEntry {
  return { name: '', email: '' };
}

export function createInitialFormValues(): RegistrationFormValues {
  return {
    studentName: '',
    contactNumber: '',
    email: '',
    participationType: 'solo',
    teamName: '',
    teamLeaderName: '',
    teamLeaderEmail: '',
    teamMembers: [createEmptyMember(), createEmptyMember()],
    songName: '',
    songLanguage: 'Hindi',
    customSongLanguage: '',
    performanceTitle: '',
    performanceType: 'Monologue',
    performanceDescription: '',
  };
}

/**
 * Safely normalizes both new `{ name, email }` member entries and any
 * legacy `string[]` entries that may exist in browser localStorage.
 */
export function normalizeStoredTeamMembers(
  raw: Array<TeamMemberEntry | string> | undefined
): TeamMemberEntry[] {
  if (!raw || raw.length === 0) return [];
  return raw
    .map((entry) => {
      if (typeof entry === 'string') {
        return { name: entry.trim(), email: '' };
      }
      return {
        name: (entry.name ?? '').trim(),
        email: (entry.email ?? '').trim().toLowerCase(),
      };
    })
    .filter((entry) => entry.name.length > 0 || entry.email.length > 0);
}

/**
 * Normalizes group team members to non-leader members only (excluding any entry
 * whose email matches teamLeaderEmail and deduplicating duplicate member emails).
 * Guarantees the Team Leader is never double-counted.
 */
export function normalizeNonLeaderTeamMembers(
  members: TeamMemberEntry[] | undefined,
  teamLeaderEmail: string | undefined
): TeamMemberEntry[] {
  if (!members || members.length === 0) return [];
  const normalizedLeaderEmail = (teamLeaderEmail ?? '').trim().toLowerCase();
  const seenEmails = new Set<string>();
  const cleaned: TeamMemberEntry[] = [];

  for (const member of members) {
    const name = (member.name ?? '').trim();
    const email = (member.email ?? '').trim().toLowerCase();
    if (!name || !email) continue;
    if (normalizedLeaderEmail && email === normalizedLeaderEmail) continue;
    if (seenEmails.has(email)) continue;
    seenEmails.add(email);
    cleaned.push({ name, email });
  }
  return cleaned;
}

/**
 * Canonical participant headcount:
 * - Solo: strictly 1
 * - Group: 1 (Team Leader) + unique non-leader teamMembers
 */
export function computeCanonicalParticipantCount(
  participationType: ParticipationType,
  teamMembers: TeamMemberEntry[] | undefined,
  teamLeaderEmail?: string
): number {
  if (participationType === 'solo') return 1;
  const nonLeaderMembers = normalizeNonLeaderTeamMembers(teamMembers, teamLeaderEmail);
  return 1 + nonLeaderMembers.length;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizePhoneDigits(raw: string): string {
  return raw.replace(/[\s\-().+]/g, '');
}

export function isValidPhoneNumber(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (!/^[+\d\s\-().]+$/.test(trimmed)) return false;
  const digits = normalizePhoneDigits(trimmed);
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidEmail(raw: string): boolean {
  return EMAIL_PATTERN.test(raw.trim());
}

export function countValidationErrors(errors: RegistrationFormErrors): number {
  let count = 0;
  for (const [key, value] of Object.entries(errors)) {
    if (key === 'teamMemberErrors') continue;
    if (typeof value === 'string' && value.length > 0) {
      count += 1;
    }
  }
  return count;
}

export function validateRegistrationForm(
  activity: ActivityId,
  values: RegistrationFormValues
): RegistrationFormErrors {
  const errors: RegistrationFormErrors = {};

  if (values.participationType === 'solo') {
    if (!values.studentName.trim()) {
      errors.studentName = 'Please enter your full name.';
    } else if (values.studentName.trim().length < 2) {
      errors.studentName = 'Name should be at least 2 characters.';
    }

    if (!values.contactNumber.trim()) {
      errors.contactNumber = 'Please enter a valid mobile number.';
    } else if (!isValidPhoneNumber(values.contactNumber)) {
      errors.contactNumber = 'Enter a valid 10 to 15 digit mobile number.';
    }

    if (!values.email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!isValidEmail(values.email)) {
      errors.email = 'Enter a valid email address (e.g., name@example.com).';
    }
  } else {
    if (!values.teamName.trim()) {
      errors.teamName = 'Please enter your team name.';
    }

    if (!values.teamLeaderName.trim()) {
      errors.teamLeaderName = 'Please enter the team leader name.';
    } else if (values.teamLeaderName.trim().length < 2) {
      errors.teamLeaderName = 'Team leader name should be at least 2 characters.';
    }

    if (!values.teamLeaderEmail.trim()) {
      errors.teamLeaderEmail = 'Please enter the team leader email ID.';
    } else if (!isValidEmail(values.teamLeaderEmail)) {
      errors.teamLeaderEmail = 'Enter a valid team leader email ID.';
    }

    if (!values.contactNumber.trim()) {
      errors.contactNumber = 'Please enter a valid mobile number.';
    } else if (!isValidPhoneNumber(values.contactNumber)) {
      errors.contactNumber = 'Enter a valid 10 to 15 digit mobile number.';
    }

    const memberErrors: Record<number, TeamMemberFieldError> = {};
    let populatedRowCount = 0;

    values.teamMembers.forEach((member, index) => {
      const name = member.name.trim();
      const email = member.email.trim();
      if (!name && !email) return;

      populatedRowCount += 1;
      const rowError: TeamMemberFieldError = {};
      if (!name) {
        rowError.name = 'Enter member name.';
      } else if (name.length < 2) {
        rowError.name = 'Name must be at least 2 characters.';
      }
      if (!email) {
        rowError.email = 'Enter member email ID.';
      } else if (!isValidEmail(email)) {
        rowError.email = 'Enter a valid email ID.';
      }

      if (rowError.name || rowError.email) {
        memberErrors[index] = rowError;
      }
    });

    if (populatedRowCount === 0) {
      errors.teamMembers = 'Please add at least 1 team member with name and email ID.';
      memberErrors[0] = {
        name: 'Enter member name.',
        email: 'Enter member email ID.',
      };
      errors.teamMemberErrors = memberErrors;
    } else if (Object.keys(memberErrors).length > 0) {
      errors.teamMembers = 'Please complete each team member name and valid email ID.';
      errors.teamMemberErrors = memberErrors;
    }
  }

  if (activity === 'singing' || activity === 'dance') {
    if (!values.songName.trim()) {
      errors.songName = 'Please enter the song or track name.';
    }
    if (!values.songLanguage.trim()) {
      errors.songLanguage = 'Please choose a song language or style.';
    } else if (values.songLanguage === 'Other' && !values.customSongLanguage.trim()) {
      errors.customSongLanguage = 'Please specify the song language or genre.';
    }
  } else if (activity === 'acting') {
    if (!values.performanceTitle.trim()) {
      errors.performanceTitle = 'Please enter your performance title.';
    }
    if (!values.performanceType.trim()) {
      errors.performanceType = 'Please choose a performance type.';
    }
    if (!values.performanceDescription.trim()) {
      errors.performanceDescription = 'Add a short description of your act or theme.';
    } else if (values.performanceDescription.trim().length < 10) {
      errors.performanceDescription =
        'Please write at least 10 characters describing your performance.';
    }
  }

  return errors;
}

export function buildRegistrationPayload(
  activity: ActivityId,
  values: RegistrationFormValues,
  now: Date = new Date()
): PreparedRegistrationPayload {
  const prefix = activity.slice(0, 3).toUpperCase();
  const suffix = String(now.getTime()).slice(-5);
  const resolvedLanguage =
    values.songLanguage === 'Other'
      ? values.customSongLanguage.trim()
      : values.songLanguage.trim();

  const isGroup = values.participationType === 'group';
  const primaryName = isGroup ? values.teamLeaderName.trim() : values.studentName.trim();
  const primaryEmail = (isGroup ? values.teamLeaderEmail : values.email).trim().toLowerCase();

  const payload: PreparedRegistrationPayload = {
    submissionId: `FP26-${prefix}-${suffix}`,
    submittedAtIso: now.toISOString(),
    activity,
    studentName: primaryName,
    contactNumber: values.contactNumber.trim(),
    email: primaryEmail,
    participationType: values.participationType,
    performanceDescription: values.performanceDescription.trim(),
    requiresSeparateAudioSubmission: activity === 'singing' || activity === 'dance',
  };

  if (isGroup) {
    const teamLeaderEmail = values.teamLeaderEmail.trim().toLowerCase();
    const cleanedMembers = normalizeNonLeaderTeamMembers(values.teamMembers, teamLeaderEmail);

    payload.teamName = values.teamName.trim();
    payload.teamLeaderName = values.teamLeaderName.trim();
    payload.teamLeaderEmail = teamLeaderEmail;
    payload.teamMembers = cleanedMembers;
    payload.participantCount = computeCanonicalParticipantCount(
      'group',
      cleanedMembers,
      teamLeaderEmail
    );
  } else {
    payload.participantCount = 1;
  }

  if (activity === 'singing' || activity === 'dance') {
    payload.songName = values.songName.trim();
    payload.songLanguage = resolvedLanguage;
  } else {
    payload.performanceTitle = values.performanceTitle.trim();
    payload.performanceType = values.performanceType.trim();
  }

  return payload;
}
