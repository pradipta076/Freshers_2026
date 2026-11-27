export interface ContactEntry {
  id: string;
  name: string;
  mobileNumber: string;
  email: string;
  updatedAtIso: string;
}

export interface UploadedFileMeta {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAtIso: string;
}

export interface TeamEntry {
  id: string;
  teamName: string;
  teamLeaderName: string;
  members: string[];
  mobileNumber: string;
  email: string;
  files: UploadedFileMeta[];
  updatedAtIso: string;
}

export interface ContactDraft {
  name: string;
  mobileNumber: string;
  email: string;
}

export interface TeamDraft {
  teamName: string;
  teamLeaderName: string;
  members: string[];
  mobileNumber: string;
  email: string;
  files: UploadedFileMeta[];
}

export type ContactErrors = Partial<Record<keyof ContactDraft, string>>;
export type TeamErrors = Partial<Record<'teamName' | 'teamLeaderName' | 'members' | 'mobileNumber' | 'email', string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidOptionalEmail(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return EMAIL_PATTERN.test(trimmed);
}

export function isValidOptionalMobile(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (!/^[+\d\s\-().]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/[\s\-().+]/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function createEmptyContactDraft(): ContactDraft {
  return {
    name: '',
    mobileNumber: '',
    email: '',
  };
}

export function validateContactDraft(draft: ContactDraft): ContactErrors {
  const errors: ContactErrors = {};
  if (!draft.name.trim()) {
    errors.name = 'Please enter a contact name.';
  }
  if (!isValidOptionalMobile(draft.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid 10 to 15 digit mobile number.';
  }
  if (!isValidOptionalEmail(draft.email)) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function createEmptyTeamDraft(): TeamDraft {
  return {
    teamName: '',
    teamLeaderName: '',
    members: ['', ''],
    mobileNumber: '',
    email: '',
    files: [],
  };
}

export function addMemberField(members: string[]): string[] {
  return [...members, ''];
}

export function updateMemberAt(members: string[], index: number, value: string): string[] {
  return members.map((member, idx) => (idx === index ? value : member));
}

export function removeMemberAt(members: string[], index: number): string[] {
  if (members.length <= 1) {
    return [''];
  }
  return members.filter((_, idx) => idx !== index);
}

export function normalizeMembersList(members: string[]): string[] {
  return members.map((m) => m.trim()).filter(Boolean);
}

export function validateTeamDraft(draft: TeamDraft): TeamErrors {
  const errors: TeamErrors = {};
  if (!draft.teamName.trim()) {
    errors.teamName = 'Please enter a team name.';
  }
  if (!draft.teamLeaderName.trim()) {
    errors.teamLeaderName = 'Please enter the team leader name.';
  }
  const nonEmptyMembers = normalizeMembersList(draft.members);
  if (nonEmptyMembers.length === 0) {
    errors.members = 'Please enter at least one team member name.';
  }
  if (!isValidOptionalMobile(draft.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid 10 to 15 digit mobile number.';
  }
  if (!isValidOptionalEmail(draft.email)) {
    errors.email = 'Enter a valid email address.';
  }
  return errors;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
