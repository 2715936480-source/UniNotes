import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Archive,
  LayoutGrid,
  LayoutList,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CourseArchiveRow } from '../components/CourseArchiveRow';
import { CourseCard } from '../components/CourseCard';
import { CourseFilterSidebar } from '../components/CourseFilterSidebar';
import { PdfPreviewModal } from '../components/PdfPreviewModal';
import {
  VolumetricLightBanner,
  type LightBannerTheme,
} from '../components/VolumetricLightBanner';
import { resolveSubmitTarget } from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';
import {
  translateContributor,
  translateExamType,
  translateResourceType,
} from '../i18n/translations';
import {
  EXAM_TYPE_LABELS,
  FILE_FORMAT_LABELS,
  RESOURCE_TYPE_LABELS,
  type Course,
  type ExamType,
  type ResourceItem,
  type ResourceType,
} from '../types/course';
import { buildAppLink, getCatalogCourses } from '../utils/catalog';
import { filterAndSearchCourses, getUniqueColleges } from '../utils/search';
import {
  getDownloadFilename,
  isPreviewableInBrowser,
  resolveStorageUrl,
} from '../utils/storage';

type HomeLayout = 'ocw' | 'hf';
type ResultTab = 'courses' | 'resources';
type SortKey = 'default' | 'resources' | 'name';

const EXAM_KEYS = Object.keys(EXAM_TYPE_LABELS) as ExamType[];
const RESOURCE_KEYS = Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[];

function toggleInList<T>(list: T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

function matchesFacets(
  course: Course,
  colleges: string[],
  examTypes: ExamType[],
  resourceTypes: ResourceType[],
): boolean {
  if (colleges.length > 0 && !colleges.includes(course.college)) {
    return false;
  }
  if (examTypes.length > 0 && !examTypes.includes(course.examType)) {
    return false;
  }
  if (
    resourceTypes.length > 0 &&
    !course.resources.some((item) => resourceTypes.includes(item.type))
  ) {
    return false;
  }
  return true;
}

function sortCourses(items: Course[], sortBy: SortKey): Course[] {
  if (sortBy === 'resources') {
    return [...items].sort(
      (a, b) =>
        b.resources.length - a.resources.length ||
        b.updatedAt.localeCompare(a.updatedAt),
    );
  }
  if (sortBy === 'name') {
    return [...items].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  }
  return items;
}

interface ViewToggleProps {
  layout: HomeLayout;
  ariaLabel: string;
  archiveTitle: string;
  compactTitle: string;
  onChange: (next: HomeLayout) => void;
}

function ViewToggle({
  layout,
  ariaLabel,
  archiveTitle,
  compactTitle,
  onChange,
}: ViewToggleProps) {
  const baseClass =
    'flex h-9 w-10 items-center justify-center border border-[#D1D5DB] transition-colors dark:border-[#27302D]';

  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex shrink-0 items-center">
      <button
        type="button"
        title={archiveTitle}
        aria-label={archiveTitle}
        aria-pressed={layout === 'ocw'}
        onClick={() => onChange('ocw')}
        className={`${baseClass} rounded-l-[4px] ${
          layout === 'ocw'
            ? 'bg-[#F3F4F6] text-[#111827] dark:bg-[#1E2623] dark:text-[#F3F4F6]'
            : 'bg-white text-[#9CA3AF] hover:text-[#374151] dark:bg-[#141918] dark:text-[#6B7280] dark:hover:text-[#D1D5DB]'
        }`}
      >
        <LayoutList className="h-4 w-4" strokeWidth={2} />
      </button>
      <button
        type="button"
        title={compactTitle}
        aria-label={compactTitle}
        aria-pressed={layout === 'hf'}
        onClick={() => onChange('hf')}
        className={`${baseClass} -ml-px rounded-r-[4px] ${
          layout === 'hf'
            ? 'bg-[#F3F4F6] text-[#111827] dark:bg-[#1E2623] dark:text-[#F3F4F6]'
            : 'bg-white text-[#9CA3AF] hover:text-[#374151] dark:bg-[#141918] dark:text-[#6B7280] dark:hover:text-[#D1D5DB]'
        }`}
      >
        <LayoutGrid className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}

interface FlattenedResource {
  course: Course;
  resource: ResourceItem;
}

export function HomePage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, t } = useI18n();

  const layout: HomeLayout = searchParams.get('layout') === 'hf' ? 'hf' : 'ocw';
  const bannerTheme: LightBannerTheme =
    searchParams.get('banner') === 'obsidian' ? 'obsidian' : 'forest';
  const activeTab: ResultTab =
    searchParams.get('tab') === 'resources' ? 'resources' : 'courses';
  const urlCollege = searchParams.get('college') ?? '';

  const [query, setQuery] = useState('');
  const [selectedColleges, setSelectedColleges] = useState<string[]>(() =>
    urlCollege ? [urlCollege] : [],
  );
  const [selectedExamTypes, setSelectedExamTypes] = useState<ExamType[]>([]);
  const [selectedResourceTypes, setSelectedResourceTypes] = useState<ResourceType[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<{
    resource: ResourceItem;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (urlCollege) {
      setSelectedColleges((prev) =>
        prev.length === 1 && prev[0] === urlCollege ? prev : [urlCollege],
      );
    }
  }, [urlCollege]);

  const courses = useMemo(
    () => getCatalogCourses(location.search),
    [location.search],
  );
  const colleges = useMemo(() => getUniqueColleges(courses), [courses]);
  const totalResources = useMemo(
    () => courses.reduce((sum, item) => sum + item.resources.length, 0),
    [courses],
  );

  const searchedCourses = useMemo(
    () => filterAndSearchCourses(courses, { query }),
    [courses, query],
  );

  const matchedCourses = useMemo(() => {
    const filtered = searchedCourses.filter((course) =>
      matchesFacets(
        course,
        selectedColleges,
        selectedExamTypes,
        selectedResourceTypes,
      ),
    );
    return sortCourses(filtered, sortBy);
  }, [
    searchedCourses,
    selectedColleges,
    selectedExamTypes,
    selectedResourceTypes,
    sortBy,
  ]);

  const matchedResources = useMemo<FlattenedResource[]>(() => {
    const list: FlattenedResource[] = [];
    for (const course of matchedCourses) {
      for (const resource of course.resources) {
        if (
          selectedResourceTypes.length > 0 &&
          !selectedResourceTypes.includes(resource.type)
        ) {
          continue;
        }
        list.push({ course, resource });
      }
    }

    if (sortBy === 'name') {
      return list.sort((a, b) =>
        a.resource.title.localeCompare(b.resource.title, 'zh-CN'),
      );
    }
    return list.sort((a, b) =>
      b.resource.updatedAt.localeCompare(a.resource.updatedAt),
    );
  }, [matchedCourses, selectedResourceTypes, sortBy]);

  const facetCounts = useMemo(() => {
    const forCollege = searchedCourses.filter((course) =>
      matchesFacets(course, [], selectedExamTypes, selectedResourceTypes),
    );
    const collegeCounts: Record<string, number> = {};
    for (const item of colleges) {
      collegeCounts[item] = 0;
    }
    for (const course of forCollege) {
      collegeCounts[course.college] = (collegeCounts[course.college] ?? 0) + 1;
    }

    const forExam = searchedCourses.filter((course) =>
      matchesFacets(course, selectedColleges, [], selectedResourceTypes),
    );
    const examTypeCounts = Object.fromEntries(
      EXAM_KEYS.map((key) => [key, 0]),
    ) as Record<ExamType, number>;
    for (const course of forExam) {
      examTypeCounts[course.examType] += 1;
    }

    const forResource = searchedCourses.filter((course) =>
      matchesFacets(course, selectedColleges, selectedExamTypes, []),
    );
    const resourceTypeCounts = Object.fromEntries(
      RESOURCE_KEYS.map((key) => [key, 0]),
    ) as Record<ResourceType, number>;
    for (const course of forResource) {
      for (const key of RESOURCE_KEYS) {
        if (course.resources.some((r) => r.type === key)) {
          resourceTypeCounts[key] += 1;
        }
      }
    }

    return { collegeCounts, examTypeCounts, resourceTypeCounts };
  }, [
    searchedCourses,
    colleges,
    selectedColleges,
    selectedExamTypes,
    selectedResourceTypes,
  ]);

  const submitTarget = resolveSubmitTarget();
  const activeFacetCount =
    selectedColleges.length +
    selectedExamTypes.length +
    selectedResourceTypes.length;
  const hasActiveFilter = Boolean(query.trim() || activeFacetCount > 0);

  const handleLayoutChange = (nextLayout: HomeLayout) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('layout', nextLayout);
    setSearchParams(nextParams, { replace: true });
  };

  const handleTabChange = (nextTab: ResultTab) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'resources') {
      nextParams.set('tab', 'resources');
    } else {
      nextParams.delete('tab');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleToggleCollege = (value: string) => {
    const next = toggleInList(selectedColleges, value);
    setSelectedColleges(next);
    const nextParams = new URLSearchParams(searchParams);
    if (next.length === 1) {
      nextParams.set('college', next[0]);
    } else {
      nextParams.delete('college');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleToggleExamType = (value: ExamType) => {
    setSelectedExamTypes((prev) => toggleInList(prev, value));
  };

  const handleToggleResourceType = (value: ResourceType) => {
    setSelectedResourceTypes((prev) => toggleInList(prev, value));
  };

  const handleReset = () => {
    setQuery('');
    setSelectedColleges([]);
    setSelectedExamTypes([]);
    setSelectedResourceTypes([]);
    if (searchParams.has('college')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('college');
      setSearchParams(nextParams, { replace: true });
    }
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };

  const getCourseHref = (courseId: string) =>
    buildAppLink(`/course/${courseId}`, location.search, {
      preserveLayout: true,
    });

  const renderViewToggle = () => (
    <ViewToggle
      layout={layout}
      ariaLabel={t.viewToggleAria}
      archiveTitle={t.viewArchiveTitle}
      compactTitle={t.viewCompactTitle}
      onChange={handleLayoutChange}
    />
  );

  const renderEmptyCatalog = () => (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <Archive className="h-9 w-9 text-[#9CA3AF] dark:text-[#6B7280]" strokeWidth={1.5} />
      <p className="mt-3 text-sm font-medium text-[#374151] dark:text-[#D1D5DB]">
        {t.emptyCatalogText}
      </p>
      <a
        href={submitTarget.href}
        {...(submitTarget.isExternal
          ? { target: '_blank', rel: 'noopener noreferrer' }
          : {})}
        className="mt-5 inline-flex h-10 items-center justify-center rounded-[4px] border-b-2 border-[#0F5132] bg-[#15803D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#16A34A]"
      >
        {t.emptyCatalogCta}
      </a>
    </div>
  );

  const renderEmptyResults = () => (
    <div className="rounded-[4px] border border-[#D4D4D8] bg-white px-6 py-16 text-center dark:border-[#27302D] dark:bg-[#141918]">
      <p className="text-sm font-medium text-[#374151] dark:text-[#D1D5DB]">
        {activeTab === 'courses' ? t.emptyCoursesResult : t.emptyResourcesResult}
      </p>
      <button
        type="button"
        onClick={handleReset}
        className="mt-4 inline-flex h-9 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-4 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#1B2220] dark:text-[#F3F4F6] dark:hover:bg-[#232C29]"
      >
        {t.resetButton}
      </button>
    </div>
  );

  const renderResultsToolbar = () => {
    const count =
      activeTab === 'courses' ? matchedCourses.length : matchedResources.length;

    return (
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#27302D]">
        <div
          className="-mb-px flex items-center gap-6"
          role="tablist"
          aria-label={t.tabListAria}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'courses'}
            onClick={() => handleTabChange('courses')}
            className={`border-b-[3px] pb-3 text-sm transition-colors ${
              activeTab === 'courses'
                ? 'border-[#155E3D] font-bold text-[#111827] dark:border-[#34D399] dark:text-[#F3F4F6]'
                : 'border-transparent font-medium text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'
            }`}
          >
            {t.tabCourses}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'resources'}
            onClick={() => handleTabChange('resources')}
            className={`border-b-[3px] pb-3 text-sm transition-colors ${
              activeTab === 'resources'
                ? 'border-[#155E3D] font-bold text-[#111827] dark:border-[#34D399] dark:text-[#F3F4F6]'
                : 'border-transparent font-medium text-[#4B5563] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'
            }`}
          >
            {t.tabResources}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 pb-2.5">
          <span className="text-sm tabular-nums text-[#374151] dark:text-[#D1D5DB]">
            <strong className="font-bold text-[#111827] dark:text-[#F3F4F6]">
              {count}
            </strong>{' '}
            {activeTab === 'courses' ? t.coursesUnit(count) : t.resourcesUnit(count)}
          </span>

          <label className="flex items-center gap-2 text-sm text-[#374151] dark:text-[#D1D5DB]">
            <span>{t.sortLabel}</span>
            <select
              aria-label={t.sortAria}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 rounded-[4px] border border-[#D1D5DB] bg-white px-2.5 text-sm text-[#111827] focus:border-[#155E3D] focus:outline-none dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:focus:border-[#34D399]"
            >
              <option value="default">{t.sortDefault}</option>
              {activeTab === 'courses' && (
                <option value="resources">{t.sortResources}</option>
              )}
              <option value="name">{t.sortName}</option>
            </select>
          </label>

          {renderViewToggle()}
        </div>
      </div>
    );
  };

  const renderResourceList = () => {
    if (matchedResources.length === 0) {
      return renderEmptyResults();
    }

    return (
      <div className="space-y-3.5">
        {matchedResources.map(({ course, resource }) => {
          const resolvedUrl = resolveStorageUrl(resource.storageKey);
          const canPreview =
            isPreviewableInBrowser(resource.fileFormat) && Boolean(resolvedUrl);
          const downloadName = getDownloadFilename(
            resource.storageKey,
            resource.title,
          );

          return (
            <article
              key={`${course.id}-${resource.id}`}
              className="rounded-[4px] border border-[#D4D4D8] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(0,0,0,0.08)] transition-all hover:border-[#9CA3AF] hover:shadow-[0_2px_6px_rgba(0,0,0,0.12)] sm:px-6 dark:border-[#27302D] dark:bg-[#141918] dark:shadow-none dark:hover:border-[#3B4944] dark:hover:shadow-none"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold tracking-wide text-[#155E3D] uppercase tabular-nums dark:text-[#34D399]">
                    {translateResourceType(resource.type, lang)} |{' '}
                    {FILE_FORMAT_LABELS[resource.fileFormat]}
                  </p>

                  <h3 className="mt-1 text-[17px] font-bold leading-snug text-[#111827] dark:text-[#F3F4F6]">
                    <Link
                      to={getCourseHref(course.id)}
                      className="decoration-[#111827] underline-offset-2 hover:underline dark:decoration-[#F3F4F6]"
                    >
                      {resource.title}
                    </Link>
                  </h3>

                  <p className="mt-1 text-sm tabular-nums text-[#374151] dark:text-[#D1D5DB]">
                    {course.name} · {resource.teacher} · {resource.semester} ·{' '}
                    {translateContributor(resource.contributor, lang)}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-block rounded-[2px] bg-[#F3F4F6] px-2.5 py-0.5 text-xs text-[#1F2937] dark:bg-[#1E2623] dark:text-[#D1D5DB]">
                      {course.college}
                    </span>
                    <span className="inline-block rounded-[2px] bg-[#F3F4F6] px-2.5 py-0.5 text-xs text-[#1F2937] dark:bg-[#1E2623] dark:text-[#D1D5DB]">
                      {translateExamType(course.examType, lang)}
                    </span>
                    <span className="inline-block rounded-[2px] bg-[#F3F4F6] px-2.5 py-0.5 text-xs tabular-nums text-[#1F2937] dark:bg-[#1E2623] dark:text-[#D1D5DB]">
                      {resource.fileSize}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {canPreview && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewTarget({ resource, url: resolvedUrl })
                      }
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
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  const renderCoursesContent = () => {
    if (matchedCourses.length === 0) {
      return renderEmptyResults();
    }

    if (layout === 'hf') {
      return (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {matchedCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              href={getCourseHref(course.id)}
            />
          ))}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {matchedCourses.map((course) => (
          <CourseArchiveRow
            key={course.id}
            course={course}
            href={getCourseHref(course.id)}
          />
        ))}
      </div>
    );
  };

  if (layout === 'hf') {
    return (
      <div className="bg-white dark:bg-[#0B0F0E]">
        <div className="h-[2px] w-full bg-[#15803D]" />

        <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8">
          {courses.length === 0 ? (
            <>
              <div className="flex justify-end">{renderViewToggle()}</div>
              {renderEmptyCatalog()}
            </>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
              <div className="lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                  aria-expanded={mobileFiltersOpen}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#D1D5DB] bg-white px-3 text-xs font-bold text-[#111827] hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#1E2623]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#4B5563] dark:text-[#9CA3AF]" />
                  <span>{t.filtersTitle}</span>
                  {activeFacetCount > 0 && (
                    <span className="rounded-[2px] bg-[#F3F4F6] px-1.5 font-mono text-[11px] tabular-nums text-[#155E3D] dark:bg-[#1E2623] dark:text-[#34D399]">
                      {activeFacetCount}
                    </span>
                  )}
                </button>
                {mobileFiltersOpen && (
                  <div className="mt-3 rounded-[4px] border border-[#D1D5DB] bg-[#F8F9FA] p-4 dark:border-[#27302D] dark:bg-[#141918]">
                    <CourseFilterSidebar
                      mode="hf"
                      colleges={colleges}
                      selectedColleges={selectedColleges}
                      selectedExamTypes={selectedExamTypes}
                      selectedResourceTypes={selectedResourceTypes}
                      collegeCounts={facetCounts.collegeCounts}
                      examTypeCounts={facetCounts.examTypeCounts}
                      resourceTypeCounts={facetCounts.resourceTypeCounts}
                      hasActiveFilter={hasActiveFilter}
                      totalCourses={courses.length}
                      totalResources={totalResources}
                      onToggleCollege={handleToggleCollege}
                      onToggleExamType={handleToggleExamType}
                      onToggleResourceType={handleToggleResourceType}
                      onReset={handleReset}
                    />
                  </div>
                )}
              </div>

              <div className="hidden lg:block lg:border-r lg:border-[#E5E7EB] lg:pr-6 dark:lg:border-[#27302D]">
                <CourseFilterSidebar
                  mode="hf"
                  colleges={colleges}
                  selectedColleges={selectedColleges}
                  selectedExamTypes={selectedExamTypes}
                  selectedResourceTypes={selectedResourceTypes}
                  collegeCounts={facetCounts.collegeCounts}
                  examTypeCounts={facetCounts.examTypeCounts}
                  resourceTypeCounts={facetCounts.resourceTypeCounts}
                  hasActiveFilter={hasActiveFilter}
                  totalCourses={courses.length}
                  totalResources={totalResources}
                  onToggleCollege={handleToggleCollege}
                  onToggleExamType={handleToggleExamType}
                  onToggleResourceType={handleToggleResourceType}
                  onReset={handleReset}
                />
              </div>

              <section className="min-w-0">
                <form
                  role="search"
                  onSubmit={handleSearchSubmit}
                  className="mb-5 flex w-full items-stretch"
                >
                  <div className="relative min-w-0 flex-1">
                    <label htmlFor="hf-course-search" className="sr-only">
                      {t.searchLabel}
                    </label>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF]" />
                    <input
                      id="hf-course-search"
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.searchPlaceholderCompact}
                      className="h-10 w-full rounded-l-[4px] border border-[#D1D5DB] bg-white pl-9 pr-8 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#15803D] focus:outline-none dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:placeholder:text-[#9CA3AF] dark:focus:border-[#34D399]"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label={t.clearSearchAria}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="h-10 shrink-0 rounded-r-[4px] bg-[#15803D] px-5 text-sm font-bold text-white transition-colors hover:bg-[#16A34A]"
                  >
                    {t.searchButton}
                  </button>
                </form>

                {renderResultsToolbar()}

                <div className="mt-5">
                  {activeTab === 'courses'
                    ? renderCoursesContent()
                    : renderResourceList()}
                </div>
              </section>
            </div>
          )}
        </div>

        <PdfPreviewModal
          resource={previewTarget?.resource ?? null}
          url={previewTarget?.url ?? ''}
          onClose={() => setPreviewTarget(null)}
        />
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#0B0F0E]">
      <VolumetricLightBanner theme={bannerTheme}>
        <div className="mx-auto max-w-[1280px] px-4 py-9 text-center sm:px-6 sm:py-11 lg:px-8">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[32px]">
            {t.heroTitle}
          </h1>
          <p className="mt-2 text-sm text-white/75 sm:text-[15px]">
            {t.heroSubtitle}
          </p>

          <form
            role="search"
            onSubmit={handleSearchSubmit}
            className="mx-auto mt-6 flex w-full max-w-[680px] items-stretch"
          >
            <div className="relative flex-1">
              <label htmlFor="ocw-course-search" className="sr-only">
                {t.searchLabel}
              </label>
              <input
                id="ocw-course-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-11 w-full rounded-l-[4px] border-0 bg-white pl-4 pr-9 text-[15px] text-[#111827] placeholder:text-[#6B7280] focus:ring-2 focus:ring-[#15803D] focus:outline-none focus:ring-inset dark:border dark:border-r-0 dark:border-[#2F3A36] dark:bg-[#141918] dark:text-[#F3F4F6] dark:placeholder:text-[#9CA3AF] dark:focus:border-[#34D399] dark:focus:ring-[#34D399]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t.clearSearchAria}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] dark:text-[#9CA3AF] dark:hover:bg-[#1E2623] dark:hover:text-[#F3F4F6]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="h-11 shrink-0 rounded-r-[4px] bg-[#15803D] px-6 text-[15px] font-bold text-white transition-colors hover:bg-[#16A34A]"
            >
              {t.searchButton}
            </button>
          </form>

          <p className="mt-3 text-xs tabular-nums text-white/60">
            {t.universityName} · {courses.length} {t.coursesUnit(courses.length)} ·{' '}
            {totalResources} {t.resourcesUnit(totalResources)}
            {colleges.length > 0 ? ` · ${t.collegesStat(colleges.length)}` : ''}
          </p>
        </div>
      </VolumetricLightBanner>

      <div className="mx-auto max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        {courses.length === 0 ? (
          <>
            <div className="flex justify-end">{renderViewToggle()}</div>
            {renderEmptyCatalog()}
          </>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-9">
            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-expanded={mobileFiltersOpen}
                className="inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-[#D1D5DB] bg-white px-3 text-xs font-bold text-[#111827] hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#1E2623]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#4B5563] dark:text-[#9CA3AF]" />
                <span>{t.filtersTitle}</span>
                {activeFacetCount > 0 && (
                  <span className="rounded-[2px] bg-[#F3F4F6] px-1.5 font-mono text-[11px] tabular-nums text-[#155E3D] dark:bg-[#1E2623] dark:text-[#34D399]">
                    {activeFacetCount}
                  </span>
                )}
              </button>
              {mobileFiltersOpen && (
                <div className="mt-3">
                  <CourseFilterSidebar
                    mode="ocw"
                    colleges={colleges}
                    selectedColleges={selectedColleges}
                    selectedExamTypes={selectedExamTypes}
                    selectedResourceTypes={selectedResourceTypes}
                    collegeCounts={facetCounts.collegeCounts}
                    examTypeCounts={facetCounts.examTypeCounts}
                    resourceTypeCounts={facetCounts.resourceTypeCounts}
                    hasActiveFilter={hasActiveFilter}
                    onToggleCollege={handleToggleCollege}
                    onToggleExamType={handleToggleExamType}
                    onToggleResourceType={handleToggleResourceType}
                    onReset={handleReset}
                  />
                </div>
              )}
            </div>

            <div className="hidden lg:block">
              <CourseFilterSidebar
                mode="ocw"
                colleges={colleges}
                selectedColleges={selectedColleges}
                selectedExamTypes={selectedExamTypes}
                selectedResourceTypes={selectedResourceTypes}
                collegeCounts={facetCounts.collegeCounts}
                examTypeCounts={facetCounts.examTypeCounts}
                resourceTypeCounts={facetCounts.resourceTypeCounts}
                hasActiveFilter={hasActiveFilter}
                onToggleCollege={handleToggleCollege}
                onToggleExamType={handleToggleExamType}
                onToggleResourceType={handleToggleResourceType}
                onReset={handleReset}
              />
            </div>

            <section className="min-w-0">
              {renderResultsToolbar()}

              <div className="mt-5">
                {activeTab === 'courses'
                  ? renderCoursesContent()
                  : renderResourceList()}
              </div>
            </section>
          </div>
        )}
      </div>

      <PdfPreviewModal
        resource={previewTarget?.resource ?? null}
        url={previewTarget?.url ?? ''}
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
