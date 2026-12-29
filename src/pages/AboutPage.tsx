import {
  CheckCircle2,
  ExternalLink,
  Mail,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { buildTakedownMailto, siteConfig } from '../config/site.config';

export function AboutPage() {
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
            <li>• 个人复习笔记与重难点总结</li>
            <li>• 开卷速查表、章节索引与知识框架对照表</li>
            <li>• 复习提纲、思维导图与课程论文选题经验</li>
            <li>• 考后重点回忆（知识范围与易错概念梳理）</li>
            <li>• 实验 / 大作业环境搭建与调试避坑指南</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-rose-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 text-rose-700">
            <XCircle className="h-5 w-5" />
            <h2 className="text-base font-semibold">明确拒收的合规红线</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600">
            <li>• 未经授权的完整出版教材扫描件</li>
            <li>• 涉及版权限制且教师明确禁止外传的内部材料</li>
            <li>• 任何侵犯他人隐私、学号成绩单或实名聊天截图</li>
            <li>• 夹带商业引流二维码、付费课程广告或无关外链的文件</li>
          </ul>
        </section>
      </div>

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
            维护者确认不含隐私与版权敏感内容后，统一归档至外部对象存储（Cloudflare R2 / GitHub Releases）。
          </li>
          <li>
            <span className="font-semibold text-slate-900">3. 更新索引：</span>
            在仓库的 <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">src/data/courses.json</code> 中新增条目，站点自动构建并即时上线。
          </li>
        </ol>

        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={siteConfig.submitFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            前往投稿表单
            <ExternalLink className="h-4 w-4" />
          </a>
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
