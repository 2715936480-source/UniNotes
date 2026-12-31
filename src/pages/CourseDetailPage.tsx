import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PdfPreviewModal } from '../components/PdfPreviewModal';
import { ResourceList } from '../components/ResourceList';
import {
  buildErrataUrl,
  buildTakedownMailto,
  resolveSubmitTarget,
} from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';
import {
  translateContributor,
  translateExamType,
} from '../i18n/translations';
import type { ResourceItem } from '../types/course';
import { buildAppLink, getCatalogCourses } from '../utils/catalog';

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { search } = useLocation();
  const { lang, t } = useI18n();
  const [previewTarget, setPreviewTarget] = useState<{
    resource: ResourceItem;
    url: string;
  } | null>(null);

  const courses = useMemo(() => getCatalogCourses(search), [search]);
  const course = courses.find((item) => item.id === courseId);
  const submitTarget = resolveSubmitTarget();
  const backLink = buildAppLink('/', search, { preserveLayout: true });

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-xl font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.courseNotFoundTitle}
        </h1>
        <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
          {t.courseNotFoundDesc}
        </p>
        <Link
          to={backLink}
          className="mt-6 inline-flex h-10 items-center gap-1.5 rounded-[4px] border-b-2 border-[#0F5132] bg-[#15803D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#16A34A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.backToCourses}</span>
        </Link>
      </div>
    );
  }

  const collegeLink = buildAppLink('/', search, {
    preserveLayout: true,
    extraParams: { college: course.college },
  });

  const examLabel = translateExamType(course.examType, lang);
  const eyebrow = course.code
    ? `${course.code} | ${examLabel}`
    : `${course.college} | ${examLabel}`;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <header className="border-b border-[#D1D5DB] pb-6 dark:border-[#27302D]">
        <nav
          aria-label={t.breadcrumbAria}
          className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]"
        >
          <Link
            to={backLink}
            className="transition-colors hover:text-[#111827] hover:underline dark:hover:text-[#F3F4F6]"
          >
            {t.navCourses}
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            to={collegeLink}
            className="transition-colors hover:text-[#111827] hover:underline dark:hover:text-[#F3F4F6]"
          >
            {course.college}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="truncate font-semibold text-[#111827] dark:text-[#F3F4F6]">
            {course.name}
          </span>
        </nav>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wide text-[#155E3D] uppercase tabular-nums dark:text-[#34D399]">
              {eyebrow}
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#111827] sm:text-[30px] dark:text-[#F3F4F6]">
              {course.name}
            </h1>

            <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm tabular-nums text-[#374151] dark:text-[#D1D5DB]">
              <span>{course.college}</span>
              <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                ·
              </span>
              <span>
                {course.resources.length} {t.resourcesUnit(course.resources.length)}
              </span>
              <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                ·
              </span>
              <span>{t.tipsStat(course.tips.length)}</span>
              <span aria-hidden="true" className="text-[#9CA3AF] dark:text-[#4B5563]">
                ·
              </span>
              <span>{t.updatedAt(course.updatedAt)}</span>
            </p>
          </div>

          <a
            href={submitTarget.href}
            {...(submitTarget.isExternal
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
            className="inline-flex h-9 w-fit shrink-0 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-4 text-xs font-bold text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#1E2623]"
          >
            {t.contributeCourse}
          </a>
        </div>
      </header>

      <section className="mt-8" aria-label={t.courseResourcesHeading}>
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
              {t.courseResourcesHeading}
            </h2>
            <span className="text-sm font-medium tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
              {course.resources.length} {t.resourcesUnit(course.resources.length)}
            </span>
          </div>

          <div className="flex items-center gap-5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
            <a
              href={buildErrataUrl(course.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 transition-colors hover:text-[#155E3D] dark:hover:text-[#34D399]"
            >
              {t.reportErrataCourse}
            </a>
            <a
              href={buildTakedownMailto(course.name)}
              className="underline underline-offset-2 transition-colors hover:text-[#155E3D] dark:hover:text-[#34D399]"
            >
              {t.takedownLink}
            </a>
          </div>
        </div>

        <ResourceList
          courseName={course.name}
          resources={course.resources}
          onPreview={(resource, url) => setPreviewTarget({ resource, url })}
        />
      </section>

      <section className="mt-10" aria-label={t.examTipsHeading}>
        <div className="mb-4 flex items-baseline gap-2.5">
          <h2 className="text-lg font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.examTipsHeading}
          </h2>
          {course.tips.length > 0 && (
            <span className="text-sm font-medium tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
              {t.tipsStat(course.tips.length)}
            </span>
          )}
        </div>

        {course.tips.length === 0 ? (
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF]">
            {t.noExamTipsYet}
          </p>
        ) : (
          <ul className="space-y-4">
            {course.tips.map((tip) => (
              <li
                key={tip.id}
                className="border-l-[3px] border-[#155E3D] py-1 pl-4 dark:border-[#34D399]"
              >
                <p className="text-sm leading-relaxed text-[#1F2937] dark:text-[#E5E7EB]">
                  {tip.content}
                </p>
                <p className="mt-1.5 text-xs font-medium tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
                  {translateContributor(tip.author, lang)} · {tip.semester}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[#D1D5DB] pt-5 dark:border-[#27302D]">
        <Link
          to={backLink}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111827] transition-colors hover:text-[#155E3D] dark:text-[#F3F4F6] dark:hover:text-[#34D399]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.backToCourses}</span>
        </Link>

        <a
          href={submitTarget.href}
          {...(submitTarget.isExternal
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
          className="text-sm font-bold text-[#155E3D] underline underline-offset-2 transition-opacity hover:opacity-80 dark:text-[#34D399]"
        >
          {t.contributeCourse}
        </a>
      </div>

      <PdfPreviewModal
        resource={previewTarget?.resource ?? null}
        url={previewTarget?.url ?? ''}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
