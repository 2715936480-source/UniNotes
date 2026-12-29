# UniNotes Phase 2 本地 Python CLI 工具链

本目录提供纯本地、零常驻后端的自动化审核、PDF 清洗与课程索引入库命令行工具（Python 3.10+）。

---

## 1. 安装环境

在项目根目录 `UniNotes/` 下创建独立虚拟环境并安装依赖：

```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scripts/requirements.txt
```

```bash
# macOS / Linux
python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/requirements.txt
```

---

## 2. 环境变量配置

复制根目录 `.env.example` 为 `.env`（`.env` 已被 `.gitignore` 忽略，**切勿提交真实密钥**）：

```dotenv
AI_PROVIDER=openai_compat

# Gemini OpenAI 兼容端点示例
AI_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
AI_API_KEY=your-api-key-here
AI_MODEL=gemini-2.5-flash

# DeepSeek 示例：
# AI_BASE_URL=https://api.deepseek.com
# AI_MODEL=deepseek-chat

# 本地 Ollama 示例：
# AI_BASE_URL=http://localhost:11434/v1
# AI_API_KEY=ollama
# AI_MODEL=qwen2.5:7b

# PDF 防倒卖中文页脚文案（可选自定义）
PDF_FOOTER_TEXT=UniNotes 免费开源资料库｜永久免费无套路，如果你是花钱买到的，说明你被骗了

# 手动指定中文字体文件路径（可选；留空自动探测系统字体并回退至 STSong-Light）
PDF_FONT_PATH=
```

未配置 `AI_API_KEY` 时，`audit` / `ingest` 会自动降级为纯本地离线启发式排雷模式，不会报错崩溃。

---

## 3. 常用子命令示例

所有命令均在仓库根目录通过 `python -m scripts.uninotes_cli <command>` 执行（Windows 下替换为 `.\.venv\Scripts\python.exe`）。

### (1) 校验 `src/data/courses.json`

```bash
python -m scripts.uninotes_cli validate-catalog
```

校验所有字段是否严格对齐 `src/types/course.ts`，以及课程 ID、全局资料 ID 与课内避坑提示 ID 是否唯一。

### (2) 投稿合规与防投毒初筛（`audit`）

```bash
# 纯本地零 API 成本排雷
python -m scripts.uninotes_cli audit path/to/notes.pdf --course "地理信息系统空间分析" --offline-only

# 本地排雷 + AI 三色灯审核，输出 JSON 报告
python -m scripts.uninotes_cli audit path/to/notes.pdf --course "线性代数 A" --json
```

判定等级：`RED`（高风险，退出码 `2`）> `YELLOW`（人工重点抽查）> `GREEN`（初筛未见红线）。

### (3) 清空元数据并叠加防倒卖中文页脚（`process-pdf`）

```bash
# 处理单个文件（输出到指定目录，绝不覆盖源文件）
python -m scripts.uninotes_cli process-pdf path/to/notes.pdf --output processed_pdfs/

# 批量处理整个目录（保留子目录结构）
python -m scripts.uninotes_cli process-pdf path/to/raw_dir/ --output processed_pdfs/

# 自定义页脚或字体路径
python -m scripts.uninotes_cli process-pdf path/to/notes.pdf --output processed_pdfs/ --footer "自定义免费声明" --font-path "C:\Windows\Fonts\msyh.ttc"
```

### (4) 原子新增课程资料记录（`add-resource`）

```bash
python -m scripts.uninotes_cli add-resource \
  --course-id gis-spatial-analysis \
  --resource-id gis-res-3 \
  --title "空间插值算法个人复习笔记" \
  --type notes \
  --teacher "陈志远" \
  --semester "2026-秋" \
  --storage-key "gis/gis-res-3.pdf" \
  --contributor "匿名同学" \
  --file processed_pdfs/gis-res-3.pdf
```

若 `--course-id` 尚不存在，同时补充 `--course-name`、`--college`、`--exam-type`（可选 `--course-code`）即可一并新建课程。文件大小（`fileSize`）与今日日期（`updatedAt`）自动生成。

### (5) 一站式流水线（`ingest`）

```bash
# 先 audit（RED 默认阻断退出码 2） -> process-pdf -> 可选更新 courses.json
python -m scripts.uninotes_cli ingest raw_submission.pdf \
  --course "地理信息系统空间分析" \
  --output processed_pdfs/ \
  --offline-only \
  --update-catalog \
  --course-id gis-spatial-analysis \
  --resource-id gis-res-4 \
  --title "空间分析复习提纲" \
  --type outline \
  --teacher "陈志远" \
  --semester "2026-秋" \
  --storage-key "gis/gis-res-4.pdf" \
  --contributor "林疏桐"
```

如站长人工复核确认安全需忽略 `RED` 阻断，可显式附加 `--force`。

---

## 4. 运行单元测试

所有单元测试均在 `tmp_path` 临时目录执行，绝不修改真实 `src/data/courses.json` 或 `public/sample-files/`，且不调用任何真实外网 LLM 接口：

```bash
pytest scripts/tests -v
```

---

## 5. 扩展新的 AI Provider（如原生多模态 `GeminiNativeProvider`）

架构采用策略模式与抽象基类 `BaseAuditProvider` 解耦审核流程与模型供应商：

1. 在 `scripts/uninotes_cli/providers/` 下新建文件（如 `gemini_native.py`），继承 `BaseAuditProvider`。
2. 实现 `name` 属性与 `audit(self, doc_summary: AuditInput) -> ProviderAuditResult` 方法（可直接读取 `doc_summary.file_path` 进行原生 PDF 多模态上传识别扫描件/手写笔记）。
3. 在 `scripts/uninotes_cli/providers/factory.py` 中调用 `register_provider("gemini_native", builder)` 完成注册。
4. 在 `.env` 中设置 `AI_PROVIDER=gemini_native` 或命令中传入 `--provider gemini_native` 即可无缝切换。
