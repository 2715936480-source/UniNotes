# UniNotes

面向高校学生的**零成本、纯静态、配置驱动型**开源课程笔记与复习资料共享平台（Phase 1 MVP）。

- 零门槛、免登录、无转发集赞、无广告、无限速。
- 纯前端 React + TypeScript + Vite + Tailwind CSS + `lucide-react` + `fuse.js` + `vitest`。
- 兼容 **Cloudflare Pages + R2** 或 **GitHub Releases** 边缘存储架构；本地开发直接回退读取 `public/sample-files/` 样例文件。
- 严格采用合规表述（个人复习笔记、开卷速查表、复习提纲/导图、考后重点回忆、实验避坑指南），内置开源勘误反馈与教师/版权方一键下架通道。

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动本地开发服务器
npm run dev

# 3. 类型检查 + 单元测试 + 生产构建
npx tsc --noEmit
npx vitest run
npm run build
```

## 目录结构

```text
UniNotes/
├── .env.example                 # 环境变量模板（VITE_STORAGE_BASE_URL）
├── docs/ARCHITECTURE.md         # 架构设计、数据解耦与 Phase 2 维护指南
├── public/
│   ├── _redirects               # Cloudflare Pages SPA 路由兜底
│   └── sample-files/            # Phase 1 本地联调合法样例 PDF
├── scripts/README.md            # Phase 2 Python 工具占位说明
└── src/
    ├── config/site.config.ts    # 全局站点配置（站名/校名/外链/免责声明/下架邮箱）
    ├── data/courses.json        # 核心课程与资料索引数据（100% 数据驱动）
    ├── types/course.ts          # 严格 TypeScript Data Schema
    ├── utils/                   # storage / search / contributors 工具与单元测试
    ├── components/              # 顶栏、筛选器、卡片、资料列表、PDF 预览弹窗、贡献榜、页脚
    ├── pages/                   # 首页、课程详情页、关于与投稿规范页
    ├── App.tsx
    └── main.tsx
```

## 替换真实课程数据与定制高校站点

只需修改以下**两个文件**：

1. **`src/data/courses.json`** — 替换为本校真实课程、过来人避坑提示与资料索引条目（严格遵循 `src/types/course.ts` Schema）。
2. **`src/config/site.config.ts`** — 替换为本校名称、标语、外部投稿表单链接、勘误反馈仓库地址与一键下架联系邮箱。

（当文件迁移至 Cloudflare R2 或 GitHub Releases 时，复制 `.env.example` 为 `.env` 或在 Cloudflare Pages 后台配置 `VITE_STORAGE_BASE_URL` 即可无缝切换下载地址，无需改动任何业务代码。）

## 部署到 Cloudflare Pages

- Build command: `npm run build`
- Build output directory: `dist`
- 环境变量：`VITE_STORAGE_BASE_URL`（留空则读取站内 `public/` 路径）
- 仓库已内置 `public/_redirects`，自动支持 SPA 路由直达刷新。
