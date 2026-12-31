import { buildErrataUrl } from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';
import {
  translateContributor,
  translateResourceType,
} from '../i18n/translations';
import { FILE_FORMAT_LABELS, type ResourceItem } from '../types/course';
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
  const { lang, t } = useI18n();

  if (resources.length === 0) {
    return (
      <div className="rounded-[4px] border border-[#D4D4D8] bg-white px-4 py-12 text-center text-sm text-[#4B5563] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#9CA3AF]">
        {t.noResourcesYet}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#D4D4D8] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:border-[#27302D] dark:bg-[#141918] dark:shadow-none">
      <div className="hidden border-b border-[#D4D4D8] bg-[#F3F4F6] px-5 py-2.5 text-xs font-bold text-[#111827] md:grid md:grid-cols-[minmax(0,1fr)_auto] md:gap-4 dark:border-[#27302D] dark:bg-[#1B2220] dark:text-[#F3F4F6]">
        <span>{t.resourcesTableHeader}</span>
        <span className="pr-1">{t.actionsTableHeader}</span>
      </div>

      <ul className="divide-y divide-[#E5E7EB] dark:divide-[#27302D]">
        {resources.map((item) => {
          const resolvedUrl = resolveStorageUrl(item.storageKey);
          const canPreview =
            isPreviewableInBrowser(item.fileFormat) && Boolean(resolvedUrl);
          const downloadName = getDownloadFilename(item.storageKey, item.title);
          const errataUrl = buildErrataUrl(courseName, item.title);

          const metaParts = [
            item.teacher,
            item.semester,
            item.fileSize,
            translateContributor(item.contributor, lang),
            item.updatedAt,
          ].filter(Boolean);

          return (
            <li
              key={item.id}
              className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-[#F9FAFB] md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-6 dark:hover:bg-[#1B2220]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-bold leading-snug text-[#111827] dark:text-[#F3F4F6]">
                    {item.title}
                  </h3>
                  <span className="inline-flex items-center rounded-[2px] bg-[#F3F4F6] px-2 py-0.5 text-xs font-normal text-[#1F2937] dark:bg-[#1E2623] dark:text-[#D1D5DB]">
                    {translateResourceType(item.type, lang)}
                  </span>
                  <span className="inline-flex items-center rounded-[2px] border border-[#D1D5DB] bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#374151] dark:border-[#34403C] dark:bg-[#111615] dark:text-[#D1D5DB]">
                    {FILE_FORMAT_LABELS[item.fileFormat]}
                  </span>
                  {item.highlightTag && (
                    <span className="inline-flex items-center rounded-[2px] bg-[#F3F4F6] px-2 py-0.5 text-xs font-semibold text-[#155E3D] dark:bg-[#1E2623] dark:text-[#34D399]">
                      {item.highlightTag}
                    </span>
                  )}
                </div>

                {item.description && (
                  <p className="mt-1.5 text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                    {item.description}
                  </p>
                )}

                <p className="mt-1.5 text-xs tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                  {metaParts.join(' · ')}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {canPreview && (
                  <button
                    type="button"
                    onClick={() => onPreview(item, resolvedUrl)}
                    className="inline-flex h-8 items-center justify-center rounded-[4px] bg-[#15803D] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#16A34A]"
                  >
                    {t.previewButton}
                  </button>
                )}

                <a
                  href={resolvedUrl}
                  download={downloadName}
                  className="inline-flex h-8 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-3.5 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#1B2220] dark:text-[#F3F4F6] dark:hover:bg-[#232C29]"
                >
                  {t.downloadButton}
                </a>

                <a
                  href={errataUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-1.5 text-xs font-medium text-[#4B5563] underline underline-offset-2 transition-colors hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#34D399]"
                >
                  {t.reportButton}
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
