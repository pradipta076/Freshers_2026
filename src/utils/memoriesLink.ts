const PLACEHOLDER_MARKERS = [
  'REPLACE_WITH_',
  'YOUR_FOLDER_ID',
  'PLACEHOLDER',
  'EXAMPLE_FOLDER',
] as const;

const DRIVE_FOLDER_PATH_PATTERN = /^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]{8,})\/?$/;

/**
 * Validates that a configured Memories URL is a live, safe HTTPS Google Drive folder link.
 * Rejects empty strings, placeholder tokens, non-HTTPS protocols, non-Drive domains,
 * and malformed or non-folder Drive URLs so visitors never hit broken or unsafe destinations.
 */
export function isValidGoogleDriveFolderUrl(rawUrl: string | undefined | null): boolean {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  const upper = trimmed.toUpperCase();
  if (PLACEHOLDER_MARKERS.some((marker) => upper.includes(marker))) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.hostname.toLowerCase() !== 'drive.google.com') return false;

  const match = DRIVE_FOLDER_PATH_PATTERN.exec(parsed.pathname);
  if (!match) return false;

  const folderId = match[1];
  return Boolean(folderId && !folderId.toUpperCase().includes('REPLACE'));
}
