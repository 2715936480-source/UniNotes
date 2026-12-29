# UniNotes 架构设计与维护指南

## 1. 总体架构

`UniNotes` 采用 **纯静态前端索引 + 可插拔外部边缘存储** 的零后端架构，兼容 Cloudflare Pages + Cloudflare R2（或 GitHub Releases / 本地 `public/`）：

```text
+--------------------------------------------------------------+
|  Browser (Desktop / iPad / Mobile)                           |
|  React 19 + TypeScript + Vite + Tailwind CSS + Fuse.js       |
+---------------------+-------------------------+--------------+
                      |                         |
       静态 HTML/JS/CSS & 索引数据       PDF / 资料直链预览与下载
                      |                         |
                      v                         v
+-------------------------------+  +---------------------------+
| Cloudflare Pages (SPA 托管)   |  | 对象存储（可热切换）       |
| - dist/ 构建产物              |  | - 本地: public/sample-*   |
| - public/_redirects 路由兜底  |  | - R2: cdn.example.com     |
| - src/data/courses.json       |  | - GitHub Releases 前缀    |
| - src/config/site.config.ts   |  |   (由 VITE_STORAGE_BASE_URL|
+-------------------------------+  |    环境变量统一控制)       |
                                   +---------------------------+
```

---

## 2. 数据与界面解耦设计

1. **站点配置层（`src/config/site.config.ts`）**
   - 集中管理站名、校名、标语、外部投稿表单 URL、勘误 Issue URL 模板、教师/版权下架邮箱与免责声明全文。
   - 任何高校复用本项目时，只需修改此文件即可完成整站品牌与联系通道定制。

2. **课程索引层（`src/data/courses.json`）**
   - 严格遵循 `src/types/course.ts` 中定义的 `Course[]` Schema。
   - 首页课程网格、筛选选项（学院列表自动去重聚合）、课程详情页、过来人避坑提示与荣誉贡献榜 **100% 由该 JSON 文件驱动**，界面无硬编码课程数据。

3. **存储地址抽象层（`src/utils/storage.ts`）**
   - `resolveStorageUrl(storageKey)` 读取 `import.meta.env.VITE_STORAGE_BASE_URL`：
     - **未配置或为空：** 自动回退至 `/<storageKey>`，本地联调直接读取 `public/sample-files/`。
     - **配置外部域名 / Releases 前缀：** 自动规范首尾斜杠并拼接完整 URL。
     - **`storageKey` 已为完整 `http(s)://` 链接：** 原样返回，便于平滑迁移或混用来源。

4. **纯前端检索与统计**
   - `src/utils/search.ts`：结合多维精确筛选（学院、考核方式、资料类型）与 `Fuse.js` 加权模糊搜索（支持中文子串与容错）。
   - `src/utils/contributors.ts`：实时聚合 `contributor` 字段并排除 `siteConfig.anonymousLabel`（默认 `"匿名同学"`），无数据库依赖。

---

## 3. SPA 路由兜底（Cloudflare Pages）

`public/_redirects` 文件内容固定为：

```text
/* /index.html 200
```

确保用户直接访问或刷新 `/course/gis-spatial-analysis`、`/about` 等前端路由时不会返回 404。

---

## 4. Phase 2 接棒维护指南

- **自动化工具目录：** `scripts/` 已预留给 Phase 2 放置 Python PDF 水印/标准化 CLI 与 AI 合规初筛 CLI（Phase 1 仅保留 `scripts/README.md`）。
- **`storageKey` 命名建议：** 正式接入 R2 后，推荐采用 `<college-slug>/<course-id>/<semester>-<resource-id>.pdf` 扁平语义路径，避免中文路径在部分代理或下载工具中的编码兼容问题。
- **扩展 Schema 原则：** 新增字段优先设为可选（`?`），并同步更新 `src/types/course.ts` 与单元测试，确保历史 `courses.json` 条目向后兼容。
- **PDF 预览约束：** 继续保持浏览器原生 `<iframe>` +「新标签页打开 / 直接下载」降级策略，不引入重型 `pdf.js` worker 依赖，保证首屏秒开。
