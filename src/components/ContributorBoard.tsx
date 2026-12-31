import { resolveSubmitTarget } from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';
import type { Course } from '../types/course';
import { aggregateContributors } from '../utils/contributors';

interface ContributorBoardProps {
  courses: Course[];
}

export function ContributorBoard({ courses }: ContributorBoardProps) {
  const { t } = useI18n();
  const contributors = aggregateContributors(courses);
  const submitTarget = resolveSubmitTarget();

  if (contributors.length === 0) {
    return (
      <div className="border-t border-[#E5E7EB] py-14 text-center dark:border-[#27302D]">
        <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
          {t.noContributorsYet}
        </p>
        <a
          href={submitTarget.href}
          {...(submitTarget.isExternal
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
          className="mt-4 inline-flex h-9 items-center justify-center rounded-[4px] border-b-2 border-[#0F5132] bg-[#15803D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16A34A]"
        >
          {t.navSubmit}
        </a>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[4px] border border-[#D4D4D8] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] dark:border-[#27302D] dark:bg-[#141918] dark:shadow-none">
      <div className="flex items-center justify-between border-b border-[#D4D4D8] bg-[#F3F4F6] px-4 py-2.5 text-xs font-bold text-[#111827] dark:border-[#27302D] dark:bg-[#1B2220] dark:text-[#F3F4F6]">
        <span>{t.contributorHeader}</span>
        <span>{t.statsHeader}</span>
      </div>

      <ol className="divide-y divide-[#E5E7EB] dark:divide-[#27302D]">
        {contributors.map((item, index) => (
          <li
            key={item.name}
            className="flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-[#F9FAFB] dark:hover:bg-[#1B2220]"
          >
            <div className="flex min-w-0 items-baseline gap-3">
              <span className="w-6 shrink-0 font-mono text-xs font-semibold tabular-nums text-[#155E3D] dark:text-[#34D399]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#111827] dark:text-[#F3F4F6]">
                  {item.name}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                  {item.courses.join(' · ')}
                </p>
              </div>
            </div>

            <span className="shrink-0 text-xs font-medium tabular-nums text-[#374151] dark:text-[#D1D5DB]">
              {t.contributorRowStats(item.courseCount, item.resourceCount)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
