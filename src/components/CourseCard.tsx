import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/LanguageContext';
import { translateExamType } from '../i18n/translations';
import type { Course } from '../types/course';
import { getLatestSemester } from '../utils/search';

export interface CourseCardProps {
  course: Course;
  href?: string;
}

export function CourseCard({ course, href }: CourseCardProps) {
  const { lang, t } = useI18n();
  const latestSemester = getLatestSemester(course);
  const metaParts = [
    course.college,
    translateExamType(course.examType, lang),
    `${course.resources.length} ${t.resourcesUnit(course.resources.length)}`,
    latestSemester !== '—' ? latestSemester : '',
  ].filter(Boolean);

  return (
    <Link
      to={href ?? `/course/${course.id}`}
      className="group block min-w-0 rounded-[4px] border border-[#D4D4D8] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-all hover:border-[#9CA3AF] hover:shadow-[0_2px_5px_rgba(0,0,0,0.09)] dark:border-[#27302D] dark:bg-[#141918] dark:shadow-none dark:hover:border-[#3B4944] dark:hover:shadow-none"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="truncate text-sm font-bold text-[#111827] decoration-[#111827] underline-offset-2 group-hover:underline dark:text-[#F3F4F6] dark:decoration-[#F3F4F6]">
          {course.name}
        </h3>
        {course.code && (
          <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#155E3D] dark:text-[#34D399]">
            {course.code}
          </span>
        )}
      </div>

      <p className="mt-1.5 truncate text-xs tabular-nums text-[#4B5563] dark:text-[#9CA3AF]">
        {metaParts.join(' · ')}
      </p>
    </Link>
  );
}
