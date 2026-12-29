import { Mail, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buildTakedownMailto, siteConfig } from '../config/site.config';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
              <span>开源共创与合规免责声明</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {siteConfig.openSourceNotice}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              {siteConfig.disclaimer}
            </p>
          </div>

          <div className="md:col-span-4 md:text-right">
            <p className="text-sm font-semibold text-slate-900">
              教师 / 版权方一键下架通道
            </p>
            <p className="mt-1.5 text-xs text-slate-500">
              核实后我们将在第一时间移除相关链接与文件。
            </p>
            <a
              href={buildTakedownMailto()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span className="break-all">{siteConfig.takedownEmail}</span>
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {siteConfig.siteName} · {siteConfig.universityName}
            开源课程资料共享索引
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/" className="transition-colors hover:text-slate-700">
              课程首页
            </Link>
            <Link to="/about" className="transition-colors hover:text-slate-700">
              投稿规范与合规说明
            </Link>
            <a
              href={siteConfig.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-slate-700"
            >
              GitHub 开源仓库
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
