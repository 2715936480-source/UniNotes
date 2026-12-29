import {
  AlertCircle,
  Calendar,
  Download,
  Eye,
  GraduationCap,
  HardDrive,
  Sparkles,
  User,
} from 'lucide-react';
import { buildErrataUrl } from '../config/site.config';
import {
  FILE_FORMAT_LABELS,
  RESOURCE_TYPE_LABELS,
  type ResourceItem,
} from '../types/course';
import {
  getDownloadFilename,
  isPreviewableInBrowser,
  resolveStorageUrl,
} from '../utils/storage';

interface ResourceListProps {
  courseName: string;
  resources: ResourceItem[];
  onPreview: (resource: ResourceItem, url: string) => void;
}

export function ResourceList({
  courseName,
  resources,
  onPreview,
}: ResourceListProps) {
  if (resources.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">
        该课程暂未收录资料，欢迎点击页面右上角「投稿分享」成为首位贡献者。
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {resources.map((item) => {
        const resolvedUrl = resolveStorageUrl(item.storageKey);
        const canPreview = isPreviewableInBrowser(item.fileFormat) && Boolean(resolvedUrl);
        const downloadName = getDownloadFilename(item.storageKey, item.title);
        const errataUrl = buildErrataUrl(courseName, item.title);

        return (
          <article
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 sm:p-5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
                {RESOURCE_TYPE_LABELS[item.type]}
              </span>
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                {FILE_FORMAT_LABELS[item.fileFormat]}
              </span>
              {item.highlightTag && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200/70">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  {item.highlightTag}
                </span>
              )}
            </div>

            <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900 sm:text-lg">
              {item.title}
            </h3>

            {item.description && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            )}

            <dl className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
              <div className="flex items-center gap-1">
                <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                <dt className="sr-only">授课老师</dt>
                <dd>教师：{item.teacher}</dd>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <dt className="sr-only">适用学期</dt>
                <dd>{item.semester}</dd>
              </div>
              <div className="flex items-center gap-1">
                <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                <dt className="sr-only">文件大小</dt>
                <dd>{item.fileSize}</dd>
              </div>
              <div className="flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-slate-400" />
                <dt className="sr-only">贡献者</dt>
                <dd>整理：{item.contributor}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                {canPreview && (
                  <button
                    type="button"
                    onClick={() => onPreview(item, resolvedUrl)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700"
                  >
                    <Eye className="h-4 w-4" />
                    在线预览
                  </button>
                )}

                <a
                  href={resolvedUrl}
                  download={downloadName}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  下载文件
                </a>
              </div>

              <a
                href={errataUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-amber-700"
              >
                <AlertCircle className="h-3.5 w-3.5" />
                勘误反馈
              </a>
            </div>
          </article>
        );
      })}
    </div>
  );
}
