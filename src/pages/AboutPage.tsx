import {
  buildTakedownMailto,
  getGithubSubmitIssueUrl,
  resolveSubmitTarget,
  siteConfig,
} from '../config/site.config';
import { useI18n } from '../i18n/LanguageContext';

export function AboutPage() {
  const { t } = useI18n();
  const submitTarget = resolveSubmitTarget();
  const githubSubmitUrl = getGithubSubmitIssueUrl();
  const submitLabel = submitTarget.isExternal
    ? t.aboutSubmitForm
    : t.aboutSubmitEmail;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="border-b border-[#E5E7EB] pb-8 dark:border-[#27302D]">
        <p className="font-mono text-[11px] font-bold tracking-widest text-[#155E3D] uppercase dark:text-[#34D399]">
          {t.aboutKicker}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl dark:text-[#F3F4F6]">
          {t.aboutTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
          {t.aboutIntro}
        </p>
      </header>

      <section className="border-b border-[#E5E7EB] py-8 dark:border-[#27302D]">
        <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
          {t.aboutFlowTitle}
        </h2>
        <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
          {t.aboutSteps.map((step) => (
            <li key={step.lead}>
              <span className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                {step.lead}
              </span>
              {step.bodyBeforeCode ? (
                <>
                  {step.bodyBeforeCode}{' '}
                  <code className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-xs text-[#111827] dark:bg-[#1E2623] dark:text-[#34D399]">
                    {step.code}
                  </code>{' '}
                  {step.body}
                </>
              ) : (
                step.body
              )}
            </li>
          ))}
        </ol>

        <div className="mt-6 flex flex-wrap gap-2.5">
          <a
            href={submitTarget.href}
            {...(submitTarget.isExternal
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
            className="inline-flex h-9 items-center justify-center rounded-[4px] border-b-2 border-[#0F5132] bg-[#15803D] px-4 text-sm font-bold text-white transition-colors hover:bg-[#16A34A]"
          >
            {submitLabel}
          </a>

          {submitTarget.href !== githubSubmitUrl && (
            <a
              href={githubSubmitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#1E2623]"
            >
              {t.aboutGithubIssue}
            </a>
          )}

          <a
            href={siteConfig.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#D1D5DB] dark:hover:bg-[#1E2623] dark:hover:text-[#F3F4F6]"
          >
            {t.aboutRepo}
          </a>
        </div>
      </section>

      <section className="border-b border-[#E5E7EB] py-8 dark:border-[#27302D]">
        <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
          {t.aboutRulesTitle}
        </h2>

        <div className="mt-5 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#14532D] dark:text-[#34D399]">
              {t.aboutAcceptedTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
              {t.aboutAcceptedRules.map((rule) => (
                <li key={rule} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="text-[#14532D] dark:text-[#34D399]"
                  >
                    ·
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wide text-[#111827] dark:text-[#F3F4F6]">
              {t.aboutRejectedTitle}
            </h3>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
              {t.aboutRejectedRules.map((rule) => (
                <li key={rule} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="text-[#9CA3AF] dark:text-[#6B7280]"
                  >
                    ·
                  </span>
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-l-2 border-[#E5E7EB] pl-4 dark:border-[#27302D]">
          <h3 className="text-xs font-semibold tracking-wide text-[#111827] dark:text-[#F3F4F6]">
            {t.aboutTipsTitle}
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
            {t.aboutSafeTips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="pt-8">
        <h2 className="text-base font-semibold text-[#111827] dark:text-[#F3F4F6]">
          {t.aboutDisclaimerTitle}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#D1D5DB]">
          {t.aboutDisclaimer}
        </p>
        <div className="mt-5">
          <a
            href={buildTakedownMailto()}
            className="inline-flex h-9 items-center justify-center rounded-[4px] border border-[#D1D5DB] bg-white px-4 text-sm font-semibold text-[#111827] transition-colors hover:bg-[#F3F4F6] dark:border-[#27302D] dark:bg-[#141918] dark:text-[#F3F4F6] dark:hover:bg-[#1E2623]"
          >
            {siteConfig.takedownEmail}
          </a>
        </div>
      </section>
    </div>
  );
}
