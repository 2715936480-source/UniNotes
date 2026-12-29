import { useEffect } from 'react';
import { Download, ExternalLink, X } from 'lucide-react';
import type { ResourceItem } from '../types/course';
import { getDownloadFilename } from '../utils/storage';

interface PdfPreviewModalProps {
  resource: ResourceItem | null;
  url: string;
  onClose: () => void;
}

export function PdfPreviewModal({ resource, url, onClose }: PdfPreviewModalProps) {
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
      aria-label={`预览 ${resource.title}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
              {resource.title}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {resource.teacher} · {resource.semester} · {resource.fileSize} · 整理：
              {resource.contributor}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">新标签页打开</span>
              <span className="sm:hidden">打开</span>
            </a>
            <a
              href={url}
              download={downloadName}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              下载
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭预览弹窗"
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/80 hover:text-slate-900"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 bg-slate-100">
          <iframe
            src={url}
            title={resource.title}
            className="h-full w-full border-0 bg-white"
          />
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-4 py-2 text-center text-xs text-slate-500">
          采用浏览器原生 PDF 阅读器预览（零重型依赖）。部分手机浏览器若无法内联显示，请点击上方「打开」或「下载」。
        </div>
      </div>
    </div>
  );
}
