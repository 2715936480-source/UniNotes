import {
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Mail,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  buildTakedownMailto,
  getGithubSubmitIssueUrl,
  resolveSubmitTarget,
  siteConfig,
} from '../config/site.config';

export function AboutPage() {
  const submitTarget = resolveSubmitTarget();
  const githubSubmitUrl = getGithubSubmitIssueUrl();
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
          About {siteConfig.siteName}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          关于本站与投稿合规规范
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          {siteConfig.siteName} 是面向高校学生的纯静态、零成本、配置驱动型开源课程笔记索引站。
          我们希望打破“转发集赞、私聊求资料、网盘限速”的低效循环，让同学们认真整理的优质学习经验得以长期沉淀与无门槛共享。
        </p>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-emerald-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            <h2 className="text-base font-semibold">欢迎投稿的内容类型</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            {siteConfig.acceptedContentRules.map((rule) => (
              <li key={rule}>• {rule}</li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 text-rose-700">
            <XCircle className="h-5 w-5" />
            <h2 className="text-base font-semibold">明确拒收的合规红线</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            {siteConfig.rejectedContentRules.map((rule) => (
              <li key={rule}>• {rule}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-sky-200/80 bg-sky-50/50 p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-sky-900">
          <Lightbulb className="h-5 w-5 text-sky-600" />
          <h2 className="text-base font-semibold">安全重构与合规投稿建议</h2>
        </div>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
          {siteConfig.safeRewriteTips.map((tip) => (
            <li key={tip}>• {tip}</li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center gap-2 text-slate-900">
          <ShieldCheck className="h-5 w-5 text-indigo-600" />
          <h2 className="text-base font-semibold">投稿流程与开源架构</h2>
        </div>
        <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-600">
          <li>
            <span className="font-semibold text-slate-900">1. 提交资料：</span>
            点击下方投稿入口填写课程名、授课老师、学期、考核方式与文件，可自由选择署名或「{siteConfig.anonymousLabel}」。
          </li>
          <li>
            <span className="font-semibold text-slate-900">2. 合规审核：</span>
            维护者通过本地排雷与 AI 三色灯初筛，确认不含原版课件、原卷、隐私与版权敏感内容，并自动清空 PDF 元数据、叠加防倒卖页脚后归档至外部对象存储（Cloudflare R2 / GitHub Releases）。
          </li>
          <li>
            <span className="font-semibold text-slate-900">3. 更新索引：</span>
            通过强 Schema 校验将条目原子写入 <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">src/data/courses.json</code>，站点自动构建并即时上线。
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={submitTarget.href}
            {...(submitTarget.isExternal
              ? { target: '_blank', rel: 'noopener noreferrer' }
              : {})}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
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
          {submitTarget.href !== githubSubmitUrl && (
            <a
              href={githubSubmitUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
            >
              GitHub Issue 投稿
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <a
            href={siteConfig.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            查看开源仓库
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-5 sm:p-6">
        <h2 className="text-base font-semibold text-amber-950">
          教师 / 版权方一键下架通道
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-amber-900/90">
          {siteConfig.disclaimer}
        </p>
        <a
          href={buildTakedownMailto()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100/70"
        >
          <Mail className="h-4 w-4 shrink-0" />
          <span className="break-all">发送下架沟通邮件（{siteConfig.takedownEmail}）</span>
        </a>
      </section>
    </div>
  );
}
