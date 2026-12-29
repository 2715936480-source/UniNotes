# UniNotes 架构设计与维护指南

## 1. 总体架构

`UniNotes` 采用 **纯静态前端索引 + 可插拔外部边缘存储 + 本地 Python 自动化入库工具链** 的零后端架构，兼容 Cloudflare Pages + Cloudflare R2（或 GitHub Releases / 本地 `public/`）：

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
                ^                  +---------------------------+
                |                              ^
       原子写入 courses.json             上传清洗后的 PDF
                |                              |
+--------------------------------------------------------------+
|  Phase 2 本地 Python CLI (scripts/uninotes_cli)              |
|  投稿 PDF -> 本地启发式排雷 -> AI 三色灯审核(可插拔 Provider) |
|           -> 清空元数据 + 淡色防倒卖中文页脚 -> 强 Schema 入库 |
+--------------------------------------------------------------+
```

---

## 2. 数据与界面解耦设计

1. **站点配置层（`src/config/site.config.ts`）**
   - 集中管理站名、校名、标语、外部投稿表单 URL、勘误 Issue URL 模板、教师/版权下架邮箱、免责声明与最新合规红线规则数组。
   - 任何高校复用本项目时，只需修改此文件即可完成整站品牌与联系通道定制。

2. **课程索引层（`src/data/courses.json`）**
   - 严格遵循 `src/types/course.ts` 中定义的 `Course[]` Schema（并由 Python 端 `models.py` Pydantic v2 镜像强校验）。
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

## 4. Phase 2 本地自动化入库流水线（`scripts/uninotes_cli`）

Phase 2 保持**纯本地 CLI** 定位，不引入任何常驻后端 API 服务（无 FastAPI/Flask）：

- **前置排雷引擎（`heuristics.py`）：** 零 API 成本检测横向幻灯片比例 / 幻灯片工具元数据、原卷与禁传红线词、个人隐私 PII（脱敏预览）、低文本扫描件预警。
- **可插拔 AI 审核层（`providers/` + `ai_auditor.py`）：**
  - 通过 `BaseAuditProvider(ABC)` 策略接口与 `factory.py` 注册表解耦审核流程与 LLM SDK。
  - 默认实现 `OpenAICompatibleProvider`，读取 `AI_BASE_URL` / `AI_API_KEY` / `AI_MODEL`，支持零改代码切换 Gemini OpenAI 兼容端点、DeepSeek 或本地 Ollama，并内置非规范 JSON 解析容错与异常降级（`YELLOW`）。
  - 最终三色灯取本地启发式与 AI 结果中的最高风险等级（`RED > YELLOW > GREEN`）。
- **PDF 脱敏与防倒卖页脚（`pdf_processor.py`）：** 彻底清空 `/Info` 与 XMP `/Metadata`，适配旋转页面与竖/横版尺寸，逐页居中叠加淡色中文免费声明（自动探测系统字体，缺省回退至 ReportLab 内置 CID 字体 `STSong-Light`），且严禁覆盖源文件。
- **强校验与原子入库（`catalog_manager.py`）：** 使用 Pydantic v2 镜像校验 camelCase Schema 与 ID 唯一性，自动计算 `fileSize` 与 `updatedAt`，通过临时文件 `os.replace` 原子写回 `src/data/courses.json`。
- **后续演进规范：** 接入 R2 后推荐 `storageKey` 采用 `<college-slug>/<course-id>/<semester>-<resource-id>.pdf` 扁平语义路径；如需原生多模态扫描件审核，只需新增继承 `BaseAuditProvider` 的 `GeminiNativeProvider` 并注册到 `factory.py`。
