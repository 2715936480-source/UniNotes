import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { ContributorBoard } from '../components/ContributorBoard';
import { resolveSubmitTarget } from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';
import { getCatalogCourses } from '../utils/catalog';
import { aggregateContributors } from '../utils/contributors';

export function ContributorsPage() {
  const { search } = useLocation();
  const { t } = useI18n();
  const courses = useMemo(() => getCatalogCourses(search), [search]);
  const contributors = useMemo(() => aggregateContributors(courses), [courses]);
  const totalAttributedResources = useMemo(
    () => contributors.reduce((sum, item) => sum + item.resourceCount, 0),
    [contributors],
  );
  const submitTarget = resolveSubmitTarget();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-bold tracking-widest text-[#155E3D] uppercase dark:text-[#34D399]">
            {t.contributorsKicker}
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl dark:text-[#F3F4F6]">
            {t.contributorsTitle}
          </h1>
          <p className="mt-2 text-sm text-[#374151] dark:text-[#D1D5DB]">
            {t.contributorsSubtitle}
          </p>
        </div>

        <a
          href={submitTarget.href}
          {...(submitTarget.isExternal
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
          className="inline-flex h-9 w-fit shrink-0 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-4 text-xs font-bold text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#1E2623]"
        >
          {t.navSubmit}
        </a>
      </header>

      <div className="mb-6 flex flex-wrap items-center gap-x-2 text-xs tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
        <span>{t.contributorsCountStat(contributors.length)}</span>
        <span aria-hidden="true">·</span>
        <span>{t.attributedResourcesStat(totalAttributedResources)}</span>
      </div>

      <ContributorBoard courses={courses} />
    </div>
  );
}
