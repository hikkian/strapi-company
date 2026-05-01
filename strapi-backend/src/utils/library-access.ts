import crypto from 'node:crypto';

export const LIBRARY_ACCESS_LINK_TTL_HOURS = 72;

export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function createLibraryAccessToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashLibraryAccessToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function buildLibraryAccessExpiryDate(hours = LIBRARY_ACCESS_LINK_TTL_HOURS): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

export function getLibraryAccessPublicBaseUrl(fallbackBaseUrl = ''): string {
  return sanitizeText(process.env.STRAPI_PUBLIC_URL || process.env.PUBLIC_URL || fallbackBaseUrl, 500).replace(/\/$/, '');
}

export function buildLibraryAccessDownloadUrl(token: string, fallbackBaseUrl = ''): string {
  const baseUrl = getLibraryAccessPublicBaseUrl(fallbackBaseUrl);
  if (!baseUrl) return '';
  return `${baseUrl}/api/library/access-download/${token}`;
}