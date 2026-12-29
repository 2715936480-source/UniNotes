import {
  Building2,
  Calendar,
  ChevronRight,
  FileText,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  EXAM_TYPE_LABELS,
  type Course,
  type ExamType,
} from '../types/course';
import { getLatestSemester } from '../utils/search';

const EXAM_BADGE_STYLES: Record<ExamType, string> = {
  'open-book': 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  'closed-book': 'bg-amber-50 text-amber-700 ring-amber-200/80',
  paper: 'bg-sky-50 text-sky-700 ring-sky-200/80',
  project: 'bg-violet-50 text-violet-700 ring-violet-200/80',
  other: 'bg-slate-100 text-slate-700 ring-slate-200',
};

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  const latestSemester = getLatestSemester(course);
  const highlightTag = course.resources.find((r) => r.highlightTag)?.highlightTag;

  return (
    <Link
      to={`/course/${course.id}`}
      className="group flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${EXAM_BADGE_STYLES[course.examType]}`}
          >
            {EXAM_TYPE_LABELS[course.examType]}
          </span>
          {course.code && (
            <span className="font-mono text-xs text-slate-400">{course.code}</span>
          )}
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug text-slate-900 transition-colors group-hover:text-indigo-700">
          {course.name}
        </h3>

        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{course.college}</span>
        </p>

        {highlightTag && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200/70">
              <Sparkles className="h-3 w-3 shrink-0" />
              {highlightTag}
            </span>
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            {course.resources.length} 份资料
          </span>
          {course.tips.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Lightbulb className="h-3.5 w-3.5 text-slate-400" />
              {course.tips.length} 条提示
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            {latestSemester}
          </span>
        </div>

        <span className="inline-flex items-center gap-0.5 font-medium text-indigo-600 transition-transform group-hover:translate-x-0.5">
          查看
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
