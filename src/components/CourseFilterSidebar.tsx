import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useI18n } from '../i18n/LanguageContext';
import {
  translateExamType,
  translateResourceType,
} from '../i18n/translations';
import {
  EXAM_TYPE_LABELS,
  RESOURCE_TYPE_LABELS,
  type ExamType,
  type ResourceType,
} from '../types/course';

export interface CourseFilterSidebarProps {
  mode: 'ocw' | 'hf';
  colleges: string[];
  selectedColleges: string[];
  selectedExamTypes: ExamType[];
  selectedResourceTypes: ResourceType[];
  collegeCounts: Record<string, number>;
  examTypeCounts: Record<ExamType, number>;
  resourceTypeCounts: Record<ResourceType, number>;
  hasActiveFilter: boolean;
  totalCourses?: number;
  totalResources?: number;
  onToggleCollege: (value: string) => void;
  onToggleExamType: (value: ExamType) => void;
  onToggleResourceType: (value: ResourceType) => void;
  onReset: () => void;
}

const EXAM_KEYS = Object.keys(EXAM_TYPE_LABELS) as ExamType[];
const RESOURCE_KEYS = Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[];

function SolidTriangle({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 10 10"
      className={`h-2.5 w-2.5 shrink-0 fill-[#111827] transition-transform duration-150 dark:fill-[#D1D5DB] ${
        open ? 'rotate-0' : '-rotate-90'
      }`}
    >
      <polygon points="1,2.5 9,2.5 5,8" />
    </svg>
  );
}

interface FacetBoxProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

function FacetBox({ title, isOpen, onToggle, children }: FacetBoxProps) {
  return (
    <div className="overflow-hidden rounded-[4px] border border-[#D1D5DB] bg-white dark:border-[#27302D] dark:bg-[#141918]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between bg-[#F3F4F6] px-3.5 py-2.5 text-left text-[14px] font-bold text-[#111827] transition-colors hover:bg-[#E5E7EB]/75 dark:bg-[#1B2220] dark:text-[#F3F4F6] dark:hover:bg-[#232C29]"
      >
        <span>{title}</span>
        <SolidTriangle open={isOpen} />
      </button>
      {isOpen && <div>{children}</div>}
    </div>
  );
}

export function CourseFilterSidebar({
  mode,
  colleges,
  selectedColleges,
  selectedExamTypes,
  selectedResourceTypes,
  collegeCounts,
  examTypeCounts,
  resourceTypeCounts,
  hasActiveFilter,
  totalCourses = 0,
  totalResources = 0,
  onToggleCollege,
  onToggleExamType,
  onToggleResourceType,
  onReset,
}: CourseFilterSidebarProps) {
  const { lang, t } = useI18n();
  const [openGroups, setOpenGroups] = useState({
    college: true,
    exam: true,
    resource: true,
  });
  const [collegeSearch, setCollegeSearch] = useState('');

  const toggleGroup = (key: keyof typeof openGroups) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const visibleColleges = useMemo(() => {
    const keyword = collegeSearch.trim().toLowerCase();
    if (!keyword) return colleges;
    return colleges.filter((item) => item.toLowerCase().includes(keyword));
  }, [colleges, collegeSearch]);

  if (mode === 'hf') {
    const chipClass = (active: boolean) =>
      `inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-xs transition-colors ${
        active
          ? 'border-[#15803D] bg-[#15803D] font-semibold text-white'
          : 'border-[#D1D5DB] bg-white text-[#1F2937] hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#D1D5DB] dark:hover:border-[#3B4944] dark:hover:bg-[#1E2623]'
      }`;

    const countClass = (active: boolean) =>
      `font-mono text-[11px] tabular-nums ${
        active ? 'text-white/85' : 'text-[#6B7280] dark:text-[#9CA3AF]'
      }`;

    return (
      <aside aria-label={t.filtersTitle} className="space-y-5">
        <div className="flex items-center justify-between gap-2 pb-1">
          <p className="text-xs font-medium tabular-nums text-[#374151] dark:text-[#D1D5DB]">
            {totalCourses} {t.coursesUnit(totalCourses)} · {totalResources}{' '}
            {t.resourcesUnit(totalResources)}
          </p>
          <button
            type="button"
            onClick={onReset}
            disabled={!hasActiveFilter}
            className={`text-xs underline underline-offset-2 transition-colors ${
              hasActiveFilter
                ? 'text-[#111827] hover:text-[#155E3D] dark:text-[#F3F4F6] dark:hover:text-[#34D399]'
                : 'cursor-default text-[#9CA3AF] dark:text-[#6B7280]'
            }`}
          >
            {t.clearAll}
          </button>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.collegesGroup}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {colleges.map((item) => {
              const active = selectedColleges.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleCollege(item)}
                  className={chipClass(active)}
                >
                  <span>{item}</span>
                  <span className={countClass(active)}>{collegeCounts[item] ?? 0}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-[#E5E7EB] pt-4 dark:border-[#27302D]">
          <h2 className="text-xs font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.examTypeGroup}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {EXAM_KEYS.map((value) => {
              const active = selectedExamTypes.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleExamType(value)}
                  className={chipClass(active)}
                >
                  <span>{translateExamType(value, lang)}</span>
                  <span className={countClass(active)}>
                    {examTypeCounts[value] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-[#E5E7EB] pt-4 dark:border-[#27302D]">
          <h2 className="text-xs font-bold text-[#111827] dark:text-[#F3F4F6]">
            {t.resourceTypeGroup}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {RESOURCE_KEYS.map((value) => {
              const active = selectedResourceTypes.includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleResourceType(value)}
                  className={chipClass(active)}
                >
                  <span>{translateResourceType(value, lang)}</span>
                  <span className={countClass(active)}>
                    {resourceTypeCounts[value] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label={t.filtersTitle}>
      <div className="flex items-center justify-between pb-3">
        <h2 className="text-[16px] font-bold text-[#111827] dark:text-[#F3F4F6]">
          {t.filtersTitle}
        </h2>
        <button
          type="button"
          onClick={onReset}
          disabled={!hasActiveFilter}
          className={`text-[13px] underline underline-offset-2 transition-colors ${
            hasActiveFilter
              ? 'text-[#111827] hover:text-[#155E3D] dark:text-[#F3F4F6] dark:hover:text-[#34D399]'
              : 'cursor-default text-[#6B7280] dark:text-[#6B7280]'
          }`}
        >
          {t.clearAll}
        </button>
      </div>

      <div className="space-y-3.5">
        <FacetBox
          title={t.collegesGroup}
          isOpen={openGroups.college}
          onToggle={() => toggleGroup('college')}
        >
          <div className="relative border-y border-[#D1D5DB] bg-white dark:border-[#27302D] dark:bg-[#111615]">
            <label htmlFor="facet-college-search" className="sr-only">
              {t.collegeSearchLabel}
            </label>
            <input
              id="facet-college-search"
              type="search"
              value={collegeSearch}
              onChange={(e) => setCollegeSearch(e.target.value)}
              placeholder={t.collegeSearchPlaceholder}
              className="h-9 w-full bg-white pl-3 pr-8 text-[13px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none dark:bg-[#111615] dark:text-[#F3F4F6] dark:placeholder:text-[#9CA3AF]"
            />
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF]"
            />
          </div>

          <div className="ocw-facet-scroll max-h-[264px] overflow-y-auto py-1.5">
            {visibleColleges.length === 0 ? (
              <p className="px-3 py-2 text-[13px] text-[#6B7280] dark:text-[#9CA3AF]">
                {t.noMatchingColleges}
              </p>
            ) : (
              visibleColleges.map((item) => {
                const checked = selectedColleges.includes(item);
                return (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-[13px] leading-snug text-[#111827] transition-colors hover:bg-[#F9FAFB] dark:text-[#E5E7EB] dark:hover:bg-[#1B2220]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleCollege(item)}
                        className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[2px] border-[#9CA3AF] accent-[#15803D] dark:accent-[#22C55E]"
                      />
                      <span className="truncate">{item}</span>
                    </span>
                    <span className="shrink-0 text-[13px] tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                      {collegeCounts[item] ?? 0}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </FacetBox>

        <FacetBox
          title={t.examTypeGroup}
          isOpen={openGroups.exam}
          onToggle={() => toggleGroup('exam')}
        >
          <div className="border-t border-[#D1D5DB] py-1.5 dark:border-[#27302D]">
            {EXAM_KEYS.map((value) => {
              const checked = selectedExamTypes.includes(value);
              return (
                <label
                  key={value}
                  className="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-[13px] leading-snug text-[#111827] transition-colors hover:bg-[#F9FAFB] dark:text-[#E5E7EB] dark:hover:bg-[#1B2220]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleExamType(value)}
                      className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[2px] border-[#9CA3AF] accent-[#15803D] dark:accent-[#22C55E]"
                    />
                    <span className="truncate">{translateExamType(value, lang)}</span>
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                    {examTypeCounts[value] ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        </FacetBox>

        <FacetBox
          title={t.resourceTypeGroup}
          isOpen={openGroups.resource}
          onToggle={() => toggleGroup('resource')}
        >
          <div className="border-t border-[#D1D5DB] py-1.5 dark:border-[#27302D]">
            {RESOURCE_KEYS.map((value) => {
              const checked = selectedResourceTypes.includes(value);
              return (
                <label
                  key={value}
                  className="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-[13px] leading-snug text-[#111827] transition-colors hover:bg-[#F9FAFB] dark:text-[#E5E7EB] dark:hover:bg-[#1B2220]"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleResourceType(value)}
                      className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[2px] border-[#9CA3AF] accent-[#15803D] dark:accent-[#22C55E]"
                    />
                    <span className="truncate">
                      {translateResourceType(value, lang)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                    {resourceTypeCounts[value] ?? 0}
                  </span>
                </label>
              );
            })}
          </div>
        </FacetBox>
      </div>
    </aside>
  );
}
