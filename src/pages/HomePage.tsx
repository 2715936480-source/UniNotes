import { useMemo, useState } from 'react';
import {
  BookOpenCheck,
  ExternalLink,
  Inbox,
  Mail,
  SearchX,
  Sparkles,
} from 'lucide-react';
import { ContributorBoard } from '../components/ContributorBoard';
import { CourseCard } from '../components/CourseCard';
import { SearchAndFilter } from '../components/SearchAndFilter';
import { resolveSubmitTarget, siteConfig } from '../config/site.config';
import coursesData from '../data/courses.json';
import type { Course, ExamType, ResourceType } from '../types/course';
import { filterAndSearchCourses, getUniqueColleges } from '../utils/search';

const courses = coursesData as Course[];

export function HomePage() {
  const [query, setQuery] = useState('');
  const [college, setCollege] = useState('');
  const [examType, setExamType] = useState<ExamType | ''>('');
  const [resourceType, setResourceType] = useState<ResourceType | ''>('');

  const colleges = useMemo(() => getUniqueColleges(courses), []);
  const totalResources = useMemo(
    () => courses.reduce((sum, item) => sum + item.resources.length, 0),
    [],
  );

  const matchedCourses = useMemo(
    () =>
      filterAndSearchCourses(courses, {
        query,
        college,
        examType,
        resourceType,
      }),
    [query, college, examType, resourceType],
  );

  const submitTarget = resolveSubmitTarget();

  const handleReset = () => {
    setQuery('');
    setCollege('');
    setExamType('');
    setResourceType('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <section className="mb-6 rounded-3xl border border-slate-200/80 bg-white px-5 py-7 shadow-xs sm:mb-8 sm:px-8 sm:py-10">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200/70">
          <Sparkles className="h-3.5 w-3.5" />
          零门槛 · 免登录 · 无转发集赞 · 纯静态开源
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {siteConfig.universityName} 课程笔记与复习资料库
        </h1>

        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {siteConfig.heroSubtitle}
        </p>

        <div className="mt-6 flex flex-wrap gap-3 sm:gap-6">
          <div className="rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-inset ring-slate-200/70">
            <p className="text-xl font-bold text-slate-900 sm:text-2xl">
              {courses.length}
            </p>
            <p className="text-xs text-slate-500">收录课程</p>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-inset ring-slate-200/70">
            <p className="text-xl font-bold text-slate-900 sm:text-2xl">
              {totalResources}
            </p>
            <p className="text-xs text-slate-500">开放资料</p>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-inset ring-slate-200/70">
            <p className="text-xl font-bold text-slate-900 sm:text-2xl">
              {colleges.length}
            </p>
            <p className="text-xs text-slate-500">覆盖学院</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-5 lg:col-span-8">
          <SearchAndFilter
            query={query}
            college={college}
            examType={examType}
            resourceType={resourceType}
            colleges={colleges}
            totalCount={courses.length}
            matchedCount={matchedCourses.length}
            onQueryChange={setQuery}
            onCollegeChange={setCollege}
            onExamTypeChange={setExamType}
            onResourceTypeChange={setResourceType}
            onReset={handleReset}
          />

          {courses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <Inbox className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-800">
                资料库正在整理上线中
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
                目前暂无已发布课程。欢迎{siteConfig.universityName}同学率先分享原创复习笔记、开卷速查表或实验避坑指南。
              </p>
              <a
                href={submitTarget.href}
                {...(submitTarget.isExternal
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                {submitTarget.isExternal ? (
                  <>
                    {submitTarget.label}
                    <ExternalLink className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" />
                    {submitTarget.label}
                  </>
                )}
              </a>
            </div>
          ) : matchedCourses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <SearchX className="mx-auto h-9 w-9 text-slate-300" />
              <h2 className="mt-3 text-base font-semibold text-slate-800">
                没有找到匹配的课程
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                试试缩短关键词、换用授课老师姓名，或重置筛选条件查看全部课程。
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="mt-4 inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
              >
                重置全部筛选
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {matchedCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-5 lg:col-span-4">
          <ContributorBoard courses={courses} />

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                <BookOpenCheck className="h-4.5 w-4.5" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">
                如何参与共创
              </h2>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              欢迎提交你整理的个人复习笔记、开卷速查表、复习提纲、考后重点回忆或实验避坑指南。提交时可自由选择署名或「匿名同学」。
            </p>
            <a
              href={submitTarget.href}
              {...(submitTarget.isExternal
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
            >
              {submitTarget.isExternal ? (
                <>
                  {submitTarget.label}
                  <ExternalLink className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5" />
                  {submitTarget.label}
                </>
              )}
            </a>
          </section>
        </div>
      </div>
    </div>
  );
}
