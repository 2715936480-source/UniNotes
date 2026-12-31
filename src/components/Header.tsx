import { BookOpen, Moon, Sun } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { resolveSubmitTarget, siteConfig } from '../config/site.config';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../i18n/LanguageContext';
import { buildAppLink } from '../utils/catalog';

export function Header() {
  const { pathname, search } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { lang, t, setLang } = useI18n();
  const submitTarget = resolveSubmitTarget();

  const isCatalogActive = pathname === '/' || pathname.startsWith('/course/');
  const isContributorsActive = pathname === '/contributors';
  const isAboutActive = pathname === '/about';

  const navClass = (active: boolean) =>
    `whitespace-nowrap text-xs transition-colors sm:text-sm ${
      active
        ? 'font-bold text-white underline decoration-[#22C55E] decoration-2 underline-offset-[6px]'
        : 'font-semibold text-white/85 hover:text-white'
    }`;

  const langBtnClass = (active: boolean) =>
    `rounded-[3px] px-1.5 py-0.5 text-[11px] font-semibold leading-none transition-colors ${
      active
        ? 'bg-white/15 text-white'
        : 'text-white/60 hover:text-white'
    }`;

  const themeLabel = isDark ? t.toLightLabel : t.toDarkLabel;

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-white/[0.08] bg-[#050706]">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          to={buildAppLink('/', search)}
          className="flex min-w-0 items-center gap-2.5 text-white transition-opacity hover:opacity-90"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] bg-[#15803D] text-white">
            <BookOpen className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="truncate text-[18px] font-bold tracking-tight text-white">
            {siteConfig.siteName}
          </span>
          <span className="hidden border-l border-white/20 pl-2.5 text-xs font-medium text-white/70 md:inline-block">
            {t.brandSub}
          </span>
        </Link>

        <nav
          aria-label={t.navAria}
          className="flex shrink-0 items-center gap-2.5 sm:gap-5"
        >
          <Link to={buildAppLink('/', search)} className={navClass(isCatalogActive)}>
            {t.navCourses}
          </Link>
          <Link
            to={buildAppLink('/contributors', search)}
            className={`hidden sm:inline-block ${navClass(isContributorsActive)}`}
          >
            {t.navContributors}
          </Link>
          <Link
            to={buildAppLink('/about', search)}
            className={navClass(isAboutActive)}
          >
            {t.navAbout}
          </Link>

          <a
            href={submitTarget.href}
            {...(submitTarget.isExternal
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-[4px] border-b-2 border-[#0F5132] bg-[#15803D] px-3 text-xs font-bold text-white whitespace-nowrap transition-colors hover:bg-[#16A34A] sm:h-9 sm:px-4 sm:text-sm"
          >
            {t.navSubmit}
          </a>

          <div className="flex shrink-0 items-center gap-1.5 border-l border-white/15 pl-2.5 sm:pl-3.5">
            <div
              role="group"
              aria-label={t.langSwitchAria}
              className="inline-flex h-8 items-center rounded-[4px] border border-white/15 bg-white/[0.04] p-0.5"
            >
              <button
                type="button"
                aria-pressed={lang === 'zh'}
                onClick={() => setLang('zh')}
                className={`h-full ${langBtnClass(lang === 'zh')}`}
              >
                中
              </button>
              <button
                type="button"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
                className={`h-full ${langBtnClass(lang === 'en')}`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-white/15 bg-white/[0.04] text-white/85 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
            >
              {isDark ? (
                <Sun className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}
