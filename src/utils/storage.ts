import type { FileFormat } from '../types/course';

const ABSOLUTE_URL_PATTERN = /^https?:\/\//i;

/**
 * Resolve a resource storageKey into a browser-accessible URL.
 * Supports:
 * - Absolute http(s):// URLs returned verbatim
 * - Empty VITE_STORAGE_BASE_URL falling back to local site root `/`
 * - External R2 / CDN / GitHub Releases base URLs with normalized slashes
 */
export function resolveStorageUrl(storageKey: string, baseUrlOverride?: string): string {
  const trimmedKey = storageKey.trim();
  if (!trimmedKey) {
    return '';
  }

  if (ABSOLUTE_URL_PATTERN.test(trimmedKey)) {
    return trimmedKey;
  }

  const rawBase =
    baseUrlOverride !== undefined
      ? baseUrlOverride
      : (import.meta.env.VITE_STORAGE_BASE_URL ?? '');
  const trimmedBase = rawBase.trim().replace(/\/+$/, '');
  const cleanKey = trimmedKey.replace(/^\/+/, '');

  if (!cleanKey) {
    return '';
  }

  if (!trimmedBase) {
    return `/${cleanKey}`;
  }

  return `${trimmedBase}/${cleanKey}`;
}

export function isPreviewableInBrowser(format: FileFormat): boolean {
  return format === 'pdf';
}

export function getDownloadFilename(storageKey: string, fallbackTitle?: string): string {
  const withoutQuery = storageKey.trim().split(/[?#]/)[0] ?? '';
  const segments = withoutQuery.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1];

  if (lastSegment && lastSegment.includes('.')) {
    try {
      return decodeURIComponent(lastSegment);
    } catch {
      return lastSegment;
    }
  }

  if (fallbackTitle?.trim()) {
    return fallbackTitle.trim().replace(/[\\/:*?"<>|]+/g, '_');
  }

  return 'uninotes-resource';
}
