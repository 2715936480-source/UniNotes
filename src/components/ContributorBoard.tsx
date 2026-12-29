import { Award, ExternalLink, Mail } from 'lucide-react';
import { resolveSubmitTarget } from '../config/site.config';
import type { Course } from '../types/course';
import { aggregateContributors } from '../utils/contributors';

interface ContributorBoardProps {
  courses: Course[];
}

function getRankBadgeClass(index: number): string {
  if (index === 0) return 'bg-amber-100 text-amber-800 ring-amber-200';
  if (index === 1) return 'bg-slate-200 text-slate-700 ring-slate-300';
  if (index === 2) return 'bg-orange-100 text-orange-800 ring-orange-200';
  return 'bg-slate-100 text-slate-600 ring-slate-200';
}

export function ContributorBoard({ courses }: ContributorBoardProps) {
  const contributors = aggregateContributors(courses);
  const submitTarget = resolveSubmitTarget();

  return (
    <aside
      aria-label="荣誉贡献榜"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <Award className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">荣誉贡献榜</h2>
            <p className="text-xs text-slate-500">感谢署名分享（已排除匿名）</p>
          </div>
        </div>
      </div>

      {contributors.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">暂无署名贡献记录。</p>
      ) : (
        <ol className="mt-4 space-y-2.5">
          {contributors.map((item, index) => (
            <li
              key={item.name}
              className="flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-1 ring-inset ${getRankBadgeClass(index)}`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {item.name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    涉及 {item.courseCount} 门课程
                  </p>
                </div>
              </div>

              <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-slate-200">
                {item.resourceCount} 份
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 border-t border-slate-100 pt-3.5">
        <a
          href={submitTarget.href}
          {...(submitTarget.isExternal
            ? { target: '_blank', rel: 'noopener noreferrer' }
            : {})}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/60 px-3 py-2 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
        >
          {submitTarget.isExternal ? (
            <>
              我也要分享笔记上榜
              <ExternalLink className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              <Mail className="h-3.5 w-3.5" />
              邮箱投稿参与共创
            </>
          )}
        </a>
      </div>
    </aside>
  );
}
