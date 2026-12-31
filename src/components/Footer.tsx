import { Link, useLocation } from 'react-router-dom';
import { buildTakedownMailto, siteConfig } from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';
import { buildAppLink } from '../utils/catalog';

export function Footer() {
  const { search } = useLocation();
  const { t } = useI18n();

  return (
    <footer className="border-t border-[#E5E7EB] bg-white dark:border-[#27302D] dark:bg-[#0B0F0E]">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-2.5 px-4 py-6 text-xs text-[#4B5563] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 dark:text-[#9CA3AF]">
        <p className="tabular-nums">
          © {new Date().getFullYear()} {siteConfig.siteName} · {t.footerTagline}
        </p>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <Link
            to={buildAppLink('/about', search)}
            className="transition-colors hover:text-[#111827] dark:hover:text-[#F3F4F6]"
          >
            {t.navAbout}
          </Link>
          <a
            href={buildTakedownMailto()}
            className="transition-colors hover:text-[#111827] dark:hover:text-[#F3F4F6]"
          >
            {t.footerTakedown} {siteConfig.takedownEmail}
          </a>
          <a
            href={siteConfig.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-[#111827] dark:hover:text-[#F3F4F6]"
          >
            {t.footerGithub}
          </a>
        </div>
      </div>
    </footer>
  );
}
