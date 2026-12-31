import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import { translateContributor } from '../i18n/translations';
import type { ResourceItem } from '../types/course';
import { getDownloadFilename } from '../utils/storage';

interface PdfPreviewModalProps {
  resource: ResourceItem | null;
  url: string;
  onClose: () => void;
}

export function PdfPreviewModal({ resource, url, onClose }: PdfPreviewModalProps) {
  const { lang, t } = useI18n();

  useEffect(() => {
    if (!resource) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [resource, onClose]);

  if (!resource || !url) {
    return null;
  }

  const downloadName = getDownloadFilename(resource.storageKey, resource.title);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${t.previewButton} ${resource.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-6 dark:bg-black/75"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-[4px] border border-[#D1D5DB] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.2)] dark:border-[#27302D] dark:bg-[#141918]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D1D5DB] bg-[#F3F4F6] px-4 py-3 sm:px-5 dark:border-[#27302D] dark:bg-[#1B2220]">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-bold text-[#111827] dark:text-[#F3F4F6]">
              {resource.title}
            </h2>
            <p className="mt-0.5 truncate text-xs tabular-nums text-[#374151] dark:text-[#9CA3AF]">
              {resource.teacher} · {resource.semester} · {resource.fileSize} ·{' '}
              {translateContributor(resource.contributor, lang)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-[4px] border border-[#D1D5DB] bg-white px-2.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#E5E7EB]/60 dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#232C29]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t.modalOpenNewTab}</span>
            </a>
            <a
              href={url}
              download={downloadName}
              className="inline-flex h-8 items-center rounded-[4px] bg-[#15803D] px-3 text-xs font-bold text-white transition-colors hover:bg-[#16A34A]"
            >
              {t.downloadButton}
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.modalCloseAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#374151] transition-colors hover:bg-[#D1D5DB]/60 hover:text-[#111827] dark:text-[#D1D5DB] dark:hover:bg-[#27302D] dark:hover:text-[#F3F4F6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-[#F3F4F6] dark:bg-[#0D1110]">
          <iframe
            src={url}
            title={resource.title}
            className="h-full w-full border-0 bg-white"
          />
        </div>

        <div className="border-t border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2 text-center text-xs text-[#6B7280] dark:border-[#27302D] dark:bg-[#1B2220] dark:text-[#9CA3AF]">
          {t.modalFallbackHint}
        </div>
      </div>
    </div>
  );
}
