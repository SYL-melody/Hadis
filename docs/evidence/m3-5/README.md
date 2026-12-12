# M3.5 视觉对照与验收证据

[进度和设计确认](../../M3_5_VALIDATION.md) · [旧入口与新入口](../../M3_5_UI_TRACE.md) · [UI-01 至 UI-08](../../FEATURE_MATRIX.md#m35-coverage)

这里保存可提交的记录规范与脱敏索引。[现状证据与校验清单](audit/README.md)对应 UI-01 合成工作区。以下目录在对应工作项获准后按批次建立，不能用空目录或历史图像作为通过证据。

<a id="visual"></a>

## 截图对比

对照[评审稿四个场景](../../M3_5_VALIDATION.md#design-review)。固定合成数据、窗口外框、实际内容区、系统缩放、应用字号和语言。每组记录设计版本及摘要、候选 SHA、系统版本、架构、入口编号、复现步骤和结果。

| 画面 | 操作及状态 | 必查差异 |
|---|---|---|
| 首次启动、无工作区 | 打开工作区、最近项目、目录失效 | 主要动作、键盘焦点、错误恢复 |
| 工作区已打开、模型未连接 | 保留草稿、打开模型连接、访问设置 | 不可发送原因、侧栏滚动、固定入口 |
| 聊天、工具调用及审批 | 输出、上滚、预览、批准和拒绝 | 工具目标、风险、取消、差异、结果与焦点归还 |
| 全量设置中心 | 分类与搜索、层级、编辑、预览、冲突、放弃 | 未保存提示、来源、生效时机、窄窗返回及保存 |

源码对照至少覆盖 4 场景 × 2 语言（zh-CN、en）× 2 主题（浅色、深色）× 2 窗口（1040×760、680×560），共 32 组。各交互分支另存，不能用单张图替代流程。安装版至少逐场景复走并单列实测组合。按同样条件比对确认稿、源码和安装版，检查遮挡、内容截断、焦点和操作可达性。变更设计时保留旧稿与确认记录，不能自动更新参照图来消除差异。

| 入口、场景和状态 | 语言、主题、尺寸及缩放 | 确认版本与参照图 | 源码／安装版及实机图 | 差异图、说明和处理 | 复验批次与结论 |
|---|---|---|---|---|---|
| UI-01 · 四个场景、拒绝与重试、文件 | 中文浅色 1040×760，另测英文深色 680×560 未连接与设置，DPR 1 | 尚无确认版本 | [10 张源码图片索引](audit/SHA256SUMS)，未测安装版 | [按页记录](audit/README.md) | before-01 现状取证通过。设计对照未验证 |
| UI-02 · A 1.0 | 四场景 × 中英 × 明暗 × 两种画布，DPR 1 | [原交付时待确认的评审稿](design/README.md) | [32 张核心与 28 张附加图索引](design/screens.sha256)，尚无产品对照候选 | 与现状按场景比较，实际内容区高度和数据不同，不作像素结论 | a1-review-01 原型通过。交付时审批及产品验收待办，现已获批 |
| UI-02 · 2B | 中英、明暗、两种窗口及专项状态 | A 1.0 已确认 | [正式组件的独立预览与同候选产品回归](components/README.md) | 8 组审批卡与原稿对照，正式页面未迁移 | preview-02 通过。源码与 DMG 现有业务另列，UI-08 仍待全量验证 |
| UI-03 · 真实工作台 | 两层各 32 组合另加 4 张 150% 图，DPR 1 | 已确认 A 1.0，原稿摘要不改 | [实测与包](workbench/README.md) · [系统窗口](workbench/window.json) | [清单](workbench/screens.sha256)含源码与安装并排图各 32 张。系统按钮由原生 API 另验。聊天与设置保留旧页 | `c71392f` · source-01、dmg-01、visual-01、native-01。本机通过，实际安装体验待用户确认 |

<a id="run"></a>

## 本机复跑与目录

只在本机 macOS arm64 执行。源码和 DMG 使用同一干净候选。每次执行创建新的 `test-results/m3-5/<工作项>/<候选 SHA>/<批次>/`，原型阶段另以设计版本标识。保留初次失败、复测及各自日志。历史目录和 `release/` 的旧产物先保留，避免被工具清理或覆盖。

| 相对目录 | 内容 |
|---|---|
| `visual/before/`、`visual/design/` | 现状和版本化设计参照，分别标记来源 |
| `visual/source/`、`visual/installed/`、`visual/diff/` | 实机原图及并排对照或差异图，按场景、状态、语言、主题、尺寸命名 |
| `source/` | 逐命令日志、退出码、合约、桌面报告、接收端及其他专项记录 |
| `installed/`、`delivery/` | 安装与启动证据、独立 Playwright 报告、DMG、ZIP 和 SHA-256 清单 |

按[本机功能检查](../../M3_5_VALIDATION.md#本机功能检查)逐条执行并记录实际结果。以下为后续总回归的输出路径示例，在仓库根目录使用锁定工具链。不同批次重新创建目录。

```sh
root="$PWD/test-results/m3-5/M3.5-8/$(git rev-parse HEAD)"
mkdir -p "$root"
out="$(mktemp -d "$root/run.XXXXXX")"
export HADIS_EVIDENCE_DIR="$out/source/pa11"
export HADIS_M03_EVIDENCE_DIR="$out/source/m0-3"
export HADIS_M04_EVIDENCE_DIR="$out/source/m0-4"
export HADIS_P14_EVIDENCE_DIR="$out/source/rpc"
export PLAYWRIGHT_JSON_OUTPUT_FILE="$out/source/e2e-report.json"
export HADIS_M05_EVIDENCE_DIR="$out/installed"
```

- 源码合约通过后，用 `npm run test:e2e -- --output "$out/source/electron"` 隔离 Playwright 输出。按 [P14 复验](../../M3_VALIDATION.md#m3-p14)运行 [扩展事件](../../../tests/support/m3-lifecycle.mjs)与[原生包对照](../../../tests/support/m3-package-lifecycle.mjs)，分别使用本批次 RPC 和桌面目录，不依赖旧工作树的本地脚本。
- 构建和冒烟均设 `HADIS_PACKAGE_STAGE=m2` 并启用 [M3 五项开关](../../M3_VALIDATION.md#m3-integration)。使用 `npm run package:mac`，在 `release/m2/darwin-arm64/` 执行 `shasum -a 256 -c SHA256SUMS`，保存产物和清单。在仓库根目录执行 `npm run package:smoke`。核对 `installed/darwin-arm64/installed-smoke.json`、`installed/darwin-arm64/desktop/e2e-report.json` 和实际加载的已安装应用。新增 UI 场景须核查[安装测试选择范围](../../../tests/package/macos-smoke.test.ts)，不能仅看进程退出码。
- H08 逐份核对合约 7+1、源码桌面 3+1、安装桌面 3+1 共 16 组实收记录，每层都含重载前对照。按[接收端契约](../../ARCHITECTURE.md#assistant-identity)关联两次请求、授权、指令标记、工具声明、调用 ID 和结果。每个环境单列，未跑或缺证据写「未验证」。
- 原始图像、日志、请求和安装包留在本机。仓库只记录脱敏摘要、相对路径、SHA-256、缺口和补测方法。禁止写入真实会话、凭据、个人路径或敏感截图。
