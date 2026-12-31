import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/LanguageContext';
import {
  translateExamType,
  translateResourceType,
} from '../i18n/translations';
import { FILE_FORMAT_LABELS, type Course } from '../types/course';
import { getCourseTeachers } from '../utils/catalog';
import { getLatestSemester } from '../utils/search';

export interface CourseArchiveRowProps {
  course: Course;
  href: string;
}

export function CourseArchiveRow({ course, href }: CourseArchiveRowProps) {
  const { lang, t } = useI18n();
  const teachers = getCourseTeachers(course, 2, t.teachersMoreSuffix);
  const latestSemester = getLatestSemester(course);
  const examLabel = translateExamType(course.examType, lang);

  const eyebrow = course.code
    ? `${course.code} | ${examLabel}`
    : `${course.college} | ${examLabel}`;

  const subtitle =
    [teachers, latestSemester !== '—' ? latestSemester : '']
      .filter(Boolean)
      .join(' · ') || course.college;

  const uniqueResourceLabels = Array.from(
    new Set(
      course.resources.map((item) => translateResourceType(item.type, lang)),
    ),
  );
  const allTags = Array.from(new Set([course.college, ...uniqueResourceLabels]));
  const visibleTags = allTags.slice(0, 3);
  const extraTagCount = Math.max(0, allTags.length - visibleTags.length);

  const uniqueFormats = Array.from(
    new Set(course.resources.map((item) => FILE_FORMAT_LABELS[item.fileFormat])),
  );

  return (
    <Link
      to={href}
      className="group block rounded-[4px] border border-[#D4D4D8] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-all hover:border-[#9CA3AF] hover:shadow-[0_2px_6px_rgba(0,0,0,0.12)] sm:px-6 sm:py-5 dark:border-[#27302D] dark:bg-[#141918] dark:shadow-none dark:hover:border-[#3B4944] dark:hover:shadow-none"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-wide text-[#155E3D] uppercase tabular-nums dark:text-[#34D399]">
            {eyebrow}
          </p>

          <h3 className="mt-1.5 text-[19px] font-bold leading-snug text-[#111827] decoration-[#111827] underline-offset-2 group-hover:underline sm:text-[20px] dark:text-[#F3F4F6] dark:decoration-[#F3F4F6]">
            {course.name}
          </h3>

          <p className="mt-1.5 text-sm font-normal tabular-nums text-[#374151] dark:text-[#D1D5DB]">
            {subtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="inline-block rounded-[2px] bg-[#F3F4F6] px-2.5 py-1 text-xs font-normal text-[#1F2937] dark:bg-[#1E2623] dark:text-[#D1D5DB]"
              >
                {tag}
              </span>
            ))}
            {extraTagCount > 0 && (
              <span className="pl-0.5 text-xs font-medium tabular-nums text-[#111827] dark:text-[#D1D5DB]">
                {t.moreItems(extraTagCount)}
              </span>
            )}
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-row items-center justify-between rounded-[3px] border border-[#E5E7EB] bg-[#F8F9FA] px-4 py-2.5 transition-colors group-hover:border-[#D1D5DB] group-hover:bg-[#F3F4F6] sm:h-[92px] sm:w-[136px] sm:flex-col sm:justify-center sm:px-3 sm:py-2 dark:border-[#27302D] dark:bg-[#1B2220] dark:group-hover:border-[#3B4944] dark:group-hover:bg-[#222B28]">
          <div className="flex items-baseline gap-1 sm:flex-col sm:items-center sm:gap-0.5">
            <span className="text-2xl font-bold leading-none tabular-nums text-[#111827] dark:text-[#F3F4F6]">
              {course.resources.length}
            </span>
            <span className="text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]">
              {t.resourcesShortLabel(course.resources.length)}
            </span>
          </div>

          <div className="flex items-center gap-1 font-mono text-[11px] text-[#6B7280] uppercase sm:mt-2 dark:text-[#9CA3AF]">
            <span>{uniqueFormats.slice(0, 2).join(' · ') || 'ARCHIVE'}</span>
            <ArrowRight className="h-3 w-3 text-[#6B7280] transition-transform group-hover:translate-x-0.5 group-hover:text-[#111827] dark:text-[#9CA3AF] dark:group-hover:text-[#34D399]" />
          </div>
        </div>
      </div>
    </Link>
  );
}
