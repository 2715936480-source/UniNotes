import { BookOpen, ExternalLink, Mail } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { resolveSubmitTarget, siteConfig } from '../config/site.config';

export function Header() {
  const submitTarget = resolveSubmitTarget();
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-85"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-base font-bold tracking-tight sm:text-lg">
              {siteConfig.siteName}
            </span>
            <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 sm:inline-block">
              {siteConfig.universityName}
            </span>
          </span>
        </Link>

        <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
          <NavLink to="/" end className={navLinkClass}>
            课程资料
          </NavLink>
          <NavLink to="/about" className={navLinkClass}>
            关于
          </NavLink>
          <a
            href={submitTarget.href}
            {...(submitTarget.isExternal
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
            className="ml-1 inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-indigo-700 whitespace-nowrap"
          >
            {submitTarget.isExternal ? (
              <>
                <span>投稿</span>
                <span className="hidden sm:inline">分享</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <Mail className="h-3.5 w-3.5" />
                <span>投稿</span>
              </>
            )}
          </a>
        </nav>
      </div>
    </header>
  );
}
