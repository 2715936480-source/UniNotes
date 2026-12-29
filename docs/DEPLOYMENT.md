# UniNotes 零成本上线与交接手册

本文档面向项目维护者及后续接棒的学弟学妹，采用**纯静态托管 + 轻量手动上传大文件**方案，全程无需任何云存储 SDK 或付费服务器，零成本即可长期稳定运行。

---

## 一、上线前 2 分钟定制清单

在部署前，只需要修改以下**两个核心文件**：

1. **站点配置 — `src/config/site.config.ts`**
   - `siteName` / `universityName`：改为本校名称与站名（如 `XX 大学`）。
   - `repoUrl`：改为你们自己的 GitHub 仓库地址。
   - `submitFormUrl`：默认已对齐 `.github/ISSUE_TEMPLATE/resource-submission.yml`；如改用腾讯文档或飞书收集表，直接替换此 URL 即可。
   - `errataUrlTemplate`：默认已对齐 `.github/ISSUE_TEMPLATE/errata-report.yml`，请同步替换仓库路径 `your-org/UniNotes`。
   - `takedownEmail`：改为维护团队专用的教师/版权下架联系邮箱（建议使用单独的公共邮箱，方便毕业交接）。
   - 同步替换 `.github/ISSUE_TEMPLATE/config.yml` 中的 `url` 域名为你们自己的仓库地址。

2. **课程索引 — `src/data/courses.json`**
   - 按 `src/types/course.ts` 格式替换演示数据为本校真实课程与资料条目。
   - 本地校验命令：
     ```bash
     python -m scripts.uninotes_cli validate-catalog
     ```

---

## 二、前端零成本部署（Cloudflare Pages）

1. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**，关联你们的 GitHub 仓库。
2. 填写构建配置：
   - **Framework preset**：`Vite`（或 `None`）
   - **Build command**：`npm run build`
   - **Build output directory**：`dist`
3. 在 **Environment variables** 中添加：
   - `NODE_VERSION` = `20`
   - `VITE_STORAGE_BASE_URL` = *（先留空即可跑通演示；配置好下方的文件托管后再填入实际域名并重新部署）*
4. 点击 **Save and Deploy**。仓库已内置 `public/_redirects`（`/* /index.html 200`），Cloudflare Pages 会自动将其打包至 `dist/_redirects`，确保刷新 `/course/...` 与 `/about` 等前端路由不报 404。
5. **（可选）绑定自定义域名**：在 Pages 项目 → **Custom domains** 中按指引添加子域名（如 `notes.example.edu.cn`），自动签发免费 HTTPS 证书。

---

## 三、大文件零出站费托管双方案（纯手动上传，无需 SDK）

本项目刻意不引入 `boto3` 等云存储 SDK，所有经本地 CLI 处理好的 PDF 直接在网页控制台手动上传，简单可靠且更易交接。

### 方案 1（推荐）：Cloudflare R2 控制台手动上传

Cloudflare R2 免费额度覆盖绝大多数高校站点需求，且**无出站流量费**：

1. 在 Cloudflare 控制台进入 **R2** → **Create bucket**（例如命名为 `uninotes-files`）。
2. 在 Bucket → **Settings** 中开启 **Public Access**（可使用免费 `r2.dev` 域名测试，正式上线建议绑定自定义子域名如 `https://cdn.uninotes.example.edu.cn`）。
3. 将本地运行 `process-pdf`（或 `ingest`）生成的清洗后 PDF，**按 `storageKey` 对应的目录结构**直接拖拽上传至 Bucket（例如 `storageKey` 为 `gis/gis-res-3.pdf`，就上传到 `gis/` 目录下）。
4. 回到 **Cloudflare Pages** 项目 → **Settings** → **Environment variables**，添加：
   ```text
   VITE_STORAGE_BASE_URL=https://cdn.uninotes.example.edu.cn
   ```
   （结尾是否带 `/` 均可，`src/utils/storage.ts` 会自动规范化拼接。）
5. 触发一次重新部署，所有资料的在线预览与下载即可自动切换至 R2。

### 方案 2（零绑卡过渡）：GitHub Releases 托管

如果暂时不方便开通 R2（无需绑定信用卡）：

1. 在 GitHub 仓库右侧 **Releases** → **Create a new release**，创建一个长期存放静态文件的标签，例如 `assets-pool`。
2. 将经 `process-pdf` 清洗后的 PDF 直接拖拽至 Release 的 **Attach binaries** 区域上传并发布。
3. 两种接入方式二选一：
   - **全局前缀方式**：在 Cloudflare Pages 设置环境变量：
     ```text
     VITE_STORAGE_BASE_URL=https://github.com/<your-org>/UniNotes/releases/download/assets-pool
     ```
     并在 `courses.json` 中填写对应文件名作为 `storageKey`（如 `gis-res-3.pdf`）。
   - **单条完整链接方式**：直接将 Release 中某个附件的完整 `https://github.com/...` 下载链接填入该条资料的 `storageKey`（前端会原样识别返回）。

> 注意：GitHub Releases 附件在国内部分校园网环境下加载速度可能不稳定，条件允许时优先推荐 Cloudflare R2 + 自定义域名。

---

## 四、大四无痛交接清单（5 分钟接棒指南）

### 日常维护只需要干三件事

1. **收稿**：查看 GitHub Issues（`submission` 标签）或外部投稿表单，确认投稿人已勾选合规红线。
2. **排雷与清洗（本地 CLI 一条命令搞定）**：
   ```powershell
   # 先将 .env.example 复制为 .env，按需填入 AI_API_KEY（不填则自动离线排雷）
   .\.venv\Scripts\python.exe -m scripts.uninotes_cli ingest raw\note.pdf `
     --course "课程名称" `
     --output processed_pdfs\ `
     --update-catalog `
     --course-id <course-id> `
     --resource-id <resource-id> `
     --title "资料标题" `
     --type notes `
     --teacher "授课老师" `
     --semester "2026-秋" `
     --storage-key "college/resource-id.pdf" `
     --contributor "署名或匿名同学"
   ```
   - `RED` 会默认阻断（退出码 `2`），`YELLOW` 请人工抽查页码。
   - 输出到 `processed_pdfs/` 的 PDF 已自动**清空全部原始元数据**并**逐页叠加淡色防倒卖中文页脚**。
3. **上传文件并推送索引**：
   - 将 `processed_pdfs/` 下处理好的 PDF 手动拖入 R2 Bucket（或 GitHub Release）。
   - 提交更新后的 `src/data/courses.json` 并推送至 `main` 分支 → GitHub Actions 自动跑完双栈 CI 门禁 → Cloudflare Pages 自动构建上线。

### 账号与权限交接核对表

- [ ] **GitHub 仓库**：建议将仓库迁移或归属至公共 **GitHub Organization**，添加新一届维护者为 `Owner` / `Maintainer` 后再移出毕业生权限。
- [ ] **Cloudflare 账号**：添加新维护者为成员（支持 Cloudflare Account Members），或转移域名的 DNS 托管权；确认 R2 Bucket 名称与 `VITE_STORAGE_BASE_URL` 配置文档已同步。
- [ ] **下架与联络邮箱**：移交公共下架邮箱密码与二次验证方式，确保教师/版权方沟通通道不断档。
- [ ] **本地 AI 密钥说明**：毕业生**不要**移交个人 API Key；新维护者在各自本地复制 `.env.example` 为 `.env` 填入自己的 Key 即可（或直接用 `--offline-only`）。
- [ ] **仓库状态复查**：确认未将 `.env`、`processed_pdfs/` 或未经清洗的原始投稿上传至公开仓库。
