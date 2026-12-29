import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getDownloadFilename,
  isPreviewableInBrowser,
  resolveStorageUrl,
} from './storage';

describe('resolveStorageUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns empty string for empty or whitespace storageKey', () => {
    expect(resolveStorageUrl('')).toBe('');
    expect(resolveStorageUrl('   ')).toBe('');
    expect(resolveStorageUrl('/')).toBe('');
  });

  it('falls back to local root path when base URL is empty', () => {
    expect(resolveStorageUrl('sample-files/demo-open-book-notes.pdf', '')).toBe(
      '/sample-files/demo-open-book-notes.pdf',
    );
    expect(resolveStorageUrl('/sample-files/demo-open-book-notes.pdf', '')).toBe(
      '/sample-files/demo-open-book-notes.pdf',
    );
    expect(resolveStorageUrl('///sample-files/demo.pdf', '   ')).toBe(
      '/sample-files/demo.pdf',
    );
    expect(resolveStorageUrl('sample-files/demo.pdf', '///')).toBe(
      '/sample-files/demo.pdf',
    );
  });

  it('joins external Cloudflare R2 / CDN base URL with normalized slashes', () => {
    expect(
      resolveStorageUrl(
        'gis/cheat-sheet.pdf',
        'https://cdn.uninotes.example.com',
      ),
    ).toBe('https://cdn.uninotes.example.com/gis/cheat-sheet.pdf');

    expect(
      resolveStorageUrl(
        '/gis/cheat-sheet.pdf',
        'https://cdn.uninotes.example.com///',
      ),
    ).toBe('https://cdn.uninotes.example.com/gis/cheat-sheet.pdf');
  });

  it('supports GitHub Releases download prefix', () => {
    const prefix =
      'https://github.com/example-org/UniNotes/releases/download/assets-v1/';
    expect(resolveStorageUrl('math/linear-algebra-outline.pdf', prefix)).toBe(
      'https://github.com/example-org/UniNotes/releases/download/assets-v1/math/linear-algebra-outline.pdf',
    );
  });

  it('returns absolute http(s) storageKey verbatim regardless of base URL', () => {
    const httpsUrl = 'https://files.example.edu/notes/review.pdf?v=2#page=3';
    const httpUrl = 'http://mirror.example.edu/archive/lab.zip';

    expect(resolveStorageUrl(httpsUrl, 'https://cdn.uninotes.example.com')).toBe(
      httpsUrl,
    );
    expect(resolveStorageUrl(httpUrl, '')).toBe(httpUrl);
  });

  it('reads VITE_STORAGE_BASE_URL from import.meta.env when override is omitted', () => {
    vi.stubEnv('VITE_STORAGE_BASE_URL', 'https://r2.uninotes.test/');
    expect(resolveStorageUrl('sample-files/demo-review-outline.pdf')).toBe(
      'https://r2.uninotes.test/sample-files/demo-review-outline.pdf',
    );

    vi.stubEnv('VITE_STORAGE_BASE_URL', '');
    expect(resolveStorageUrl('sample-files/demo-review-outline.pdf')).toBe(
      '/sample-files/demo-review-outline.pdf',
    );
  });
});

describe('isPreviewableInBrowser', () => {
  it('returns true only for pdf format', () => {
    expect(isPreviewableInBrowser('pdf')).toBe(true);
    expect(isPreviewableInBrowser('docx')).toBe(false);
    expect(isPreviewableInBrowser('md')).toBe(false);
    expect(isPreviewableInBrowser('zip')).toBe(false);
  });
});

describe('getDownloadFilename', () => {
  it('extracts filename cleanly without query or hash', () => {
    expect(
      getDownloadFilename(
        'https://cdn.example.com/files/demo-open-book-notes.pdf?token=abc#page=1',
      ),
    ).toBe('demo-open-book-notes.pdf');
  });

  it('falls back to sanitized title when path has no extension', () => {
    expect(getDownloadFilename('downloads/item', '线性代数:A/复习提纲')).toBe(
      '线性代数_A_复习提纲',
    );
  });
});
