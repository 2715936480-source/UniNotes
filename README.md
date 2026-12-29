# UniNotes

面向高校学生的**零成本、纯静态、配置驱动型**开源课程笔记与复习资料共享平台。

无转发集赞、无强制登录、无商业广告、无限速。通过 **Cloudflare Pages + R2 / GitHub Releases** 零成本托管，结合本地 Python 三色灯审核与 PDF 防倒卖清洗工具链，让同学们认真整理的优质学习经验得以安全、长久、无门槛地传递下去。

---

## 核心特性

- **纯静态多维检索（Phase 1）**：基于 React 19 + TypeScript + Vite + Tailwind CSS + Fuse.js，支持中文子串模糊搜索、学院 / 考核方式 / 资料类型组合筛选、原生 `iframe` 在线 PDF 预览（零重型渲染依赖）、过来人避坑提示与纯前端荣誉贡献榜（自动排除「匿名同学」）。
- **本地合规排雷与 AI 三色灯审核（Phase 2）**：纯本地 Python CLI（无常驻后端），先执行零 API 成本启发式排雷（横版 PPT 比例/工具元数据、原卷红线词、PII 隐私脱敏提示、低文本扫描件预警），再调用可插拔 `BaseAuditProvider`（默认 `OpenAICompatibleProvider`，兼容 Gemini / DeepSeek / 本地 Ollama），取更高风险合并输出 `GREEN / YELLOW / RED`。
- **PDF 元数据清空与防倒卖页脚（Phase 2）**：彻底清空 `/Info` 与 XMP `/Metadata`，适配竖版 / 横版 / 旋转页，逐页居中叠加淡色免费声明中文页脚（自动探测系统字体，缺省回退至 ReportLab 内置 CID 字体 `STSong-Light`），绝不覆盖源文件。
- **双栈 CI 门禁与开源治理（Phase 3）**：内置 GitHub Actions 并行校验（TypeScript + Vitest + Build + Pytest + `courses.json` 强 Schema 校验），配齐结构化 Issue Forms（资料投稿合规强制勾选、勘误反馈、下架申请）。

---

## 快速开始

### 1. 前端本地开发

```bash
npm install
npm run dev
```

常用校验命令：

```bash
npx tsc --noEmit
npx vitest run
npm run build
```

### 2. 本地 Python CLI 工具链

```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scripts/requirements.txt

# 直接运行全部 Python 单元测试（已由 pyproject.toml 自动配置 pythonpath）
.\.venv\Scripts\pytest.exe -v

# 校验课程索引 Schema 与 ID 唯一性
.\.venv\Scripts\python.exe -m scripts.uninotes_cli validate-catalog
```

macOS / Linux 将 `.venv\Scripts\python.exe` 与 `.venv\Scripts\pytest.exe` 替换为 `.venv/bin/python` 与 `.venv/bin/pytest` 即可。如需启用 AI 三色灯审核，请复制 `.env.example` 为 `.env` 并填入 `AI_API_KEY`（未填写时自动降级为纯本地离线排雷）。

---

## 定制本校站点（只需修改两个文件）

1. **[src/config/site.config.ts](src/config/site.config.ts)** — 修改校名、站名、标语、GitHub 仓库链接、投稿/勘误入口与下架邮箱。
2. **[src/data/courses.json](src/data/courses.json)** — 替换为本校真实课程、避坑提示与资料索引条目。

外部存储切换仅需配置环境变量 `VITE_STORAGE_BASE_URL`（留空则回退读取站内 `public/`）。

---

## 文档导航

| 文档 | 内容说明 |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 系统架构图、数据解耦设计、存储抽象与 Phase 2 流水线说明 |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Cloudflare Pages 部署、R2 / GitHub Releases 手动托管双方案与大四交接手册 |
| [scripts/README.md](scripts/README.md) | 本地 Python CLI 安装、子命令速查与新 AI Provider 扩展指南 |

---

## 合规红线与一键下架通道

- **欢迎收录**：同学原创整理的复习笔记、开卷速查表、实验 / 大作业避坑指南、脱敏后的考点结构回忆提纲（不含原题逐字稿）以及更换场景与数据的原创变式练手卷。
- **明确拒收**：未经授权的教师原版 PPT / 导出课件 PDF、老师在课程群发放的原版练习卷与期末原卷、盗版电子教材扫描件、包含个人隐私或商业引流广告的文件。
- **一键下架通道**：本站为非营利开源学习索引站，资料版权归原整理者所有。如授课教师或相关版权方认为某项内容不适宜公开展示，请直接发送邮件至站点页脚与 `src/config/site.config.ts` 中配置的联系邮箱（默认占位：`takedown@uninotes.example.edu.cn`），或通过仓库 [下架申请表单](.github/ISSUE_TEMPLATE/takedown-request.yml) 留言；核实后我们将在第一时间移除。
