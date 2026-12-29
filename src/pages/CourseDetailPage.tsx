import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  FileText,
  Lightbulb,
  Mail,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PdfPreviewModal } from '../components/PdfPreviewModal';
import { ResourceList } from '../components/ResourceList';
import {
  buildErrataUrl,
  buildTakedownMailto,
  siteConfig,
} from '../config/site.config';
import coursesData from '../data/courses.json';
import {
  EXAM_TYPE_LABELS,
  type Course,
  type ResourceItem,
} from '../types/course';

const courses = coursesData as Course[];

export function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const [previewTarget, setPreviewTarget] = useState<{
    resource: ResourceItem;
    url: string;
  } | null>(null);

  const course = courses.find((item) => item.id === courseId);

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">未找到对应课程</h1>
          <p className="mt-2 text-sm text-slate-500">
            该课程可能尚未收录或链接地址已变更。
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            返回课程列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        返回课程列表
      </Link>

      <header className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/80">
            {EXAM_TYPE_LABELS[course.examType]}
          </span>
          {course.code && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
              {course.code}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {course.name}
        </h1>

        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500 sm:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Building2 className="h-4 w-4 text-slate-400" />
            {course.college}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-slate-400" />
            共 {course.resources.length} 份学习资料
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            索引更新：{course.updatedAt}
          </span>
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
        <div className="flex min-w-0 items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>{siteConfig.openSourceNotice}</p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-3 pl-6 sm:pl-0">
          <a
            href={buildErrataUrl(course.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline decoration-amber-400 underline-offset-2 hover:text-amber-950"
          >
            提交课程勘误
          </a>
          <a
            href={buildTakedownMailto(course.name)}
            className="inline-flex items-center gap-1 font-medium underline decoration-amber-400 underline-offset-2 hover:text-amber-950"
          >
            <Mail className="h-3.5 w-3.5" />
            一键下架
          </a>
        </div>
      </div>

      {course.tips.length > 0 && (
        <section className="mt-7" aria-label="过来人避坑提示">
          <div className="mb-3 flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-semibold text-slate-900">
              过来人避坑提示
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {course.tips.map((tip) => (
              <blockquote
                key={tip.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <p className="text-sm leading-relaxed text-slate-700">
                  “{tip.content}”
                </p>
                <footer className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span>— {tip.author}</span>
                  <span>{tip.semester}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8" aria-label="资料列表">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            学习资料列表
          </h2>
          <span className="text-xs text-slate-500">
            直接预览或下载，无登录限制
          </span>
        </div>

        <ResourceList
          courseName={course.name}
          resources={course.resources}
          onPreview={(resource, url) => setPreviewTarget({ resource, url })}
        />
      </section>

      <PdfPreviewModal
        resource={previewTarget?.resource ?? null}
        url={previewTarget?.url ?? ''}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
