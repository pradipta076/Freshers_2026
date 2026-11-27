import type { ActivityId } from '../config/eventConfig';
import type { UploadedFileMeta } from './teamAndContactLogic';
import { normalizeMembersList } from './teamAndContactLogic';

export type ParticipationType = 'solo' | 'group';

export interface RegistrationFormValues {
  studentName: string;
  department: string;
  contactNumber: string;
  email: string;
  participationType: ParticipationType;
  soloStageNote: string;
  teamName: string;
  teamLeaderName: string;
  teamMembers: string[];
  files: UploadedFileMeta[];
  songName: string;
  songLanguage: string;
  customSongLanguage: string;
  performanceTitle: string;
  performanceType: string;
  performanceDescription: string;
}

export type RegistrationFormErrors = Partial<
  Record<
    | 'studentName'
    | 'department'
    | 'contactNumber'
    | 'email'
    | 'teamName'
    | 'teamLeaderName'
    | 'teamMembers'
    | 'songName'
    | 'songLanguage'
    | 'customSongLanguage'
    | 'performanceTitle'
    | 'performanceType'
    | 'performanceDescription',
    string
  >
>;

export interface PreparedRegistrationPayload {
  submissionId: string;
  submittedAtIso: string;
  activity: ActivityId;
  studentName: string;
  department: string;
  contactNumber: string;
  email: string;
  participationType: ParticipationType;
  soloStageNote?: string;
  teamName?: string;
  teamLeaderName?: string;
  teamMembers?: string[];
  participantCount?: number;
  files?: UploadedFileMeta[];
  songName?: string;
  songLanguage?: string;
  performanceTitle?: string;
  performanceType?: string;
  performanceDescription: string;
  requiresSeparateAudioSubmission: boolean;
}

export function createInitialFormValues(): RegistrationFormValues {
  return {
    studentName: '',
    department: '',
    contactNumber: '',
    email: '',
    participationType: 'solo',
    soloStageNote: '',
    teamName: '',
    teamLeaderName: '',
    teamMembers: ['', ''],
    files: [],
    songName: '',
    songLanguage: 'Hindi',
    customSongLanguage: '',
    performanceTitle: '',
    performanceType: 'Monologue',
    performanceDescription: '',
  };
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

export function validateRegistrationForm(
  activity: ActivityId,
  values: RegistrationFormValues
): RegistrationFormErrors {
  const errors: RegistrationFormErrors = {};

  if (!values.studentName.trim()) {
    errors.studentName = 'Please enter your full name.';
  } else if (values.studentName.trim().length < 2) {
    errors.studentName = 'Name should be at least 2 characters.';
  }

  if (!values.department.trim()) {
    errors.department = 'Please enter your programme or batch.';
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

  if (values.participationType === 'group') {
    if (!values.teamName.trim()) {
      errors.teamName = 'Please enter your team name.';
    }
    if (!values.teamLeaderName.trim()) {
      errors.teamLeaderName = 'Please enter the team leader name.';
    }
    const members = normalizeMembersList(values.teamMembers);
    if (members.length < 2) {
      errors.teamMembers = 'Please enter at least 2 team member names.';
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

  const payload: PreparedRegistrationPayload = {
    submissionId: `FP26-${prefix}-${suffix}`,
    submittedAtIso: now.toISOString(),
    activity,
    studentName: values.studentName.trim(),
    department: values.department.trim(),
    contactNumber: values.contactNumber.trim(),
    email: values.email.trim().toLowerCase(),
    participationType: values.participationType,
    performanceDescription: values.performanceDescription.trim(),
    requiresSeparateAudioSubmission: activity === 'singing' || activity === 'dance',
    files: values.files.length > 0 ? values.files : undefined,
  };

  if (values.participationType === 'solo') {
    if (values.soloStageNote.trim()) {
      payload.soloStageNote = values.soloStageNote.trim();
    }
  } else {
    const members = normalizeMembersList(values.teamMembers);
    payload.teamName = values.teamName.trim();
    payload.teamLeaderName = values.teamLeaderName.trim();
    payload.teamMembers = members;
    payload.participantCount = members.length;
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
