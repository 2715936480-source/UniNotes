import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  EXAM_TYPE_LABELS,
  RESOURCE_TYPE_LABELS,
  type ExamType,
  type ResourceType,
} from '../types/course';

interface SearchAndFilterProps {
  query: string;
  college: string;
  examType: ExamType | '';
  resourceType: ResourceType | '';
  colleges: string[];
  totalCount: number;
  matchedCount: number;
  onQueryChange: (value: string) => void;
  onCollegeChange: (value: string) => void;
  onExamTypeChange: (value: ExamType | '') => void;
  onResourceTypeChange: (value: ResourceType | '') => void;
  onReset: () => void;
}

export function SearchAndFilter({
  query,
  college,
  examType,
  resourceType,
  colleges,
  totalCount,
  matchedCount,
  onQueryChange,
  onCollegeChange,
  onExamTypeChange,
  onResourceTypeChange,
  onReset,
}: SearchAndFilterProps) {
  const hasActiveFilter = Boolean(query.trim() || college || examType || resourceType);

  return (
    <section
      aria-label="课程搜索与筛选"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
    >
      <div className="relative">
        <label htmlFor="course-search-input" className="sr-only">
          搜索课程、学院、老师、资料标题或避坑提示
        </label>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
        <input
          id="course-search-input"
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="搜索课程名、学院、授课老师、资料标题或避坑提示…"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-500/15"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="清空搜索关键词"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block min-w-0">
          <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-500">
            <SlidersHorizontal className="h-3 w-3" />
            所属学院
          </span>
          <select
            aria-label="按所属学院筛选"
            value={college}
            onChange={(e) => onCollegeChange(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15"
          >
            <option value="">全部学院</option>
            {colleges.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            考核方式
          </span>
          <select
            aria-label="按考核方式筛选"
            value={examType}
            onChange={(e) => onExamTypeChange(e.target.value as ExamType | '')}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15"
          >
            <option value="">全部考核方式</option>
            {(Object.entries(EXAM_TYPE_LABELS) as [ExamType, string][]).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>

        <label className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            资料类型
          </span>
          <select
            aria-label="按资料类型筛选"
            value={resourceType}
            onChange={(e) =>
              onResourceTypeChange(e.target.value as ResourceType | '')
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-3 focus:ring-indigo-500/15"
          >
            <option value="">全部资料类型</option>
            {(Object.entries(RESOURCE_TYPE_LABELS) as [ResourceType, string][]).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ),
            )}
          </select>
        </label>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <p>
          共找到{' '}
          <span className="font-semibold text-slate-900">{matchedCount}</span>{' '}
          门课程
          {matchedCount !== totalCount && (
            <span className="ml-1 text-slate-400">（总计 {totalCount} 门）</span>
          )}
        </p>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            一键重置
          </button>
        )}
      </div>
    </section>
  );
}
