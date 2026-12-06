# Hadis M0 进度与验收

**当前里程碑状态**　进行中

**上游基线**　`@earendil-works/pi-coding-agent@1.8.0`，tag `v1.8.0`，commit `867444aa64f64a5dd69efe74a620530fa5fd37ea`。

在工作项开始、验收后、遇到阻塞或主动交接前更新本页。每次换会话、换环境或开始下一项，从「当前工作项」和它关联的规格开始。这里保存当前进度、接续信息和历史证据。最新候选的验收结果见 PR 与 CI。[M0 退出条件](PRD.md#m0-exit) · [接续流程](ARCHITECTURE.md#codex-resume) · [启动提示词](M0_CODEX_PROMPT.md)

首次开工在选定的 Hadis 仓库从 M0-1 开始，Issue／PR 可随后补录。仅解压时可以先做只读交接预检。已经初始化 Git、尚无提交时记「暂无 HEAD」。接手时确认记录的工作项与当前分支、`HEAD` 和差异是否相符，保留现有未提交改动。从核对后的下一步继续，补跑受影响且证据过期或缺失的用例。

## 当前工作项

| 记录 | 当前值 |
|---|---|
| 工作项与负责人 | M0-1，Codex 本地实施，维护者已复核 macOS arm64 预检 |
| 关联 Issue／PR | 待分配 |
| 本项范围和验收入口 | F41／H03／H07，关联 P08／P12 的配置基线。[PRD 的 M0-1](PRD.md#m0-exit) · [上游升级规则](ARCHITECTURE.md#升级一批一审) · [配置映射](CONFIG_MAPPING.md) |
| 分支、工作树或 Cloud 任务 | `codex/m0-1-dependency-toolchain`，本地工作树 `5463/Hadis` |
| `HEAD` 与工作树状态 | `8b1030a69a4f254eb79032efa3b8ed514aa994de86e75fbd3c38b30a691b2fff`。开工时为分离 HEAD，工作树干净。由此提交创建本地开发分支。未提交改动包括 `package.json`、`package-lock.json`、`pi-upstream.lock.json`、`.node-version`、`.gitignore`、`.gitattributes`、`scripts/check-baseline.mjs`、`packages/config/schemas/` 和本页 |
| 已完成的工作与决定 | 开工时三份清单及备用的 `npm-shrinkwrap.json` 均不存在。为本项选定 Pi SDK 和 Electron 两项直接依赖，锁定开发与独立 CLI 使用的 Node.js、npm 和目标 OS。建立五份 schema 快照及两个漂移检查 |
| 最近的检查与证据 | `npm ci`、`npm run check:upstream`、`npm run check:config` 在 macOS 15.6 arm64 通过本地预检。实测独立 Node 与 Electron 的 Node ABI。[检查证据](#检查证据与交接演练) |
| 剩余事项和阻塞 | 最新候选 CI 证据待补。macOS x64、Windows x64 与最低 OS 实机运行未验证，当前环境只有 macOS 15.6 arm64。安装态及原生模块加载在 M0-5 验证 |
| 下一步 | 将已复核的 M0-1 候选独立提交，再从 [启动提示词](M0_CODEX_PROMPT.md) 的 M0-2 开始最小 SDK 链路与 P-A11 验收 |
| 更新人及更新时间 | Codex，2026-12-06（Asia/Shanghai） |

## 六项退出条件进度

「实现进度」使用待办、进行中、阻塞或已实现。「验证结果」使用通过、失败或未验证。工作树有未提交改动时把结果标成预检，结项按最新候选版本的证据核对。[功能及原型覆盖](FEATURE_MATRIX.md#m0-验证与正式交付)

| 工作项 | 应记录的证据 | 实现进度 | 验证结果 |
|---|---|---|---|
| M0-1 上游与工具链 | 锁文件、五份 schema、`npm ci`、`check:upstream`、`check:config` 及目标运行时 | 已实现 | macOS arm64 本地预检通过，维护者已复核。其他环境见下表 |
| M0-2 桌面链路与 H08／P-A11 | 流式、取消收敛、JSONL 恢复。P-A11 的合约用例及桌面实测逐项留证。桌面报告覆盖 macOS 至少一种目标架构和 Windows x64 | 待办 | 未验证 |
| M0-3 文件、Shell、Codemode | 文件写入及拒绝、失效审批、越界、间接调用。受控 Shell 自检或安全关闭和兼容入口 | 待办 | 未验证 |
| M0-4 原生 MCP 与凭据 | 本地服务和合成 OAuth、工具发现、取消、加密、刷新互斥和目标系统安全存储 | 待办 | 未验证 |
| M0-5 CLI/PTY 与独立安装 | `package:smoke` 在 macOS arm64、macOS x64、Windows x64 的实测、安装包 SHA-256 与内置运行时 | 待办 | 未验证 |
| M0-6 接续、追踪与 CI | 新会话接续演练。验证缺失追踪和跳过适用任务都会使检查失败。PR 的最新候选检查及证据链接 | 待办 | 未验证 |

## M0-1 工具链与配置基线

开发和独立 CLI 采用官方 Node.js 24.23.0 发行包，随附 npm 11.21.3。复验时先在 `PATH` 选择 [`.node-version`](../.node-version) 指定的 Node，核对 `node --version` 和 `npm --version`，然后运行三条 M0-1 命令。各目标 CLI 压缩包及 SHA-256 见 [工具链锁](../pi-upstream.lock.json)。[Node.js 24.23.0 发行文件及 SHA-256](https://nodejs.org/dist/v24.23.0/SHASUMS256.txt)

| 组件 | 固定版本或要求 | macOS arm64 实测 |
|---|---|---|
| Pi SDK | `1.8.0`，包声明 Node `>=22.19.0` | 独立 Node 和 Electron 内置 Node 均可导入 `createAgentSession` |
| 开发及独立 CLI | Node `24.23.0`，npm `11.21.3` | `NODE_MODULE_VERSION=137`，Node-API `10`。Pi CLI `--version` 输出 `1.8.0` |
| Electron | `45.6.1`，npm 包声明安装器使用 Node `>= 22.12.0` | 内置 Node `24.23.0`，`NODE_MODULE_VERSION=150`，Node-API `10` |

首次探测 Electron 二进制用 `node node_modules/electron/install.js` 下载并验证发布资产。原生模块按各自运行时及目标架构选用预编译件或重建。两种运行时采用相同的 Node 版本，`NODE_MODULE_VERSION` 分别为 `137` 和 `150`。安装后的 PTY 和其他原生模块加载由 M0-5 验收。[Electron v45.6.1](https://releases.electronjs.org/release/v45.6.1) · [Electron 原生模块](https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules)

| 目标 | 最低 OS | 依据与实测 |
|---|---|---|
| macOS arm64 | macOS 13.5 | Electron `Info.plist` 最低为 13.0，Node 官方包的 Mach-O `minos` 为 13.5。macOS 15.6 arm64 本地预检通过。13.5 实机未验证，当前机器为 15.6 |
| macOS x64 | macOS 13.5 | Electron 官方支持 Ventura 及以上，Node 官方 x64 包要求 13.5。运行未验证，当前无 Intel macOS 环境 |
| Windows x64 | Windows 10 | Electron 和 Node 官方支持 Windows 10 x64。运行未验证，当前无 Windows 环境 |

[Electron v45.6.1 目标平台](https://github.com/electron/electron/blob/v45.6.1/README.md#platform-support) · [Node.js v24.23.0 目标平台](https://github.com/nodejs/node/blob/v24.23.0/BUILDING.md#platform-list)

`check:upstream` 对照项目清单、npm 锁和已安装包，并检查工具链版本。`check:config` 比对固定 commit 取得的五份本地快照、已安装 Pi 的 `schemas/` 和配置映射表的文件名、源路径及 SHA-256。`.gitattributes` 对快照禁用换行转换，保留原始字节。[上游与工具链锁](../pi-upstream.lock.json) · [检查脚本](../scripts/check-baseline.mjs) · [配置映射](CONFIG_MAPPING.md) · [随快照保留的 Pi MIT 许可](../packages/config/schemas/LICENSE)

固定源码中，项目 `defaultTools: []` 在用户层已有工具数组时追加零项，保留用户工具列表。这个配置差异与映射表一致，合并及生效行为的测试随配置交付验收。[`mergeDefaultTools` 固定源码](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/core/settings-manager.ts#L120)

<a id="m0-required-checks"></a>

## M0 必跑检查

M0-1 在锁文件就绪后跑 `npm ci`，完成上游和配置基线检查。M0 结项以最新候选的以下九项检查和六项退出条件为准。交接包中的规格、记录和合成示例可用于只读预检。项目脚本依各工作项落地，再按表验收。[M0 退出条件](PRD.md#m0-exit) · [GitHub 合并检查](ARCHITECTURE.md#merge-gates)

| 必跑脚本 | 最低验收范围 |
|---|---|
| `lint`、`typecheck`、`test:unit` | 代码规范、类型及本阶段单元测试 |
| `check:upstream`、`check:config`、`check:traceability` | 固定版本、五份 schema、配置映射、工作项及用例证据追踪 |
| `test:contracts` | P-A11.1 至 P-A11.7，以及 M0 的受控文件、Shell、MCP 凭据及 CLI 协议检查 |
| `test:e2e` | 在 macOS 至少一种目标架构及 Windows x64，各从桌面入口跑 P-A11.1 至 P-A11.3 |
| `package:smoke` | 在 macOS arm64、macOS x64、Windows x64 各安装冒烟一次，使用无全局 Node.js 的环境 |

## H08／P-A11 证据

正向用例链接接收端的两份请求和权限结果。两份生效系统提示各含一次 Hadis 身份，均有获准的 `AGENTS.md` 和 `.pi/APPEND_SYSTEM.md` 标记。首份请求声明 Pi `read`，获准读取真实文件的结果随同一调用 ID 进入下一次请求。披露和读取的拒绝证据各记一行。逐个填写下表，必跑格有对应候选的实测证据才记「通过」。[接收端契约](ARCHITECTURE.md#assistant-identity) · [P-A11 必跑场景](ARCHITECTURE.md#p-a11-cases)

| 用例 ID | 场景 | 合约结果及证据 | macOS 桌面结果及证据 | Windows x64 桌面结果及证据 |
|---|---|---|---|---|
| P-A11.1 | 新建会话 | 未验证 | 未验证 | 未验证 |
| P-A11.2 | 从应用保存的 JSONL v3 恢复 | 未验证 | 未验证 | 未验证 |
| P-A11.3 | 修改两份指令文件并重载，新标记替换旧标记 | 未验证 | 未验证 | 未验证 |
| P-A11.4 | 恢复尚无 Hadis 身份的 v3 会话副本 | 未验证 | 仅合约 | 仅合约 |
| P-A11.5 | 启用自定义 `.pi/SYSTEM.md` | 未验证 | 仅合约 | 仅合约 |
| P-A11.6 | 拒绝发送未授权的项目指令 | 未验证 | 仅合约 | 仅合约 |
| P-A11.7 | 拒绝 Pi `read` 的未授权文件读取 | 未验证 | 仅合约 | 仅合约 |

## 检查证据与交接演练

为实际运行的检查追加结果。较长的日志用证据路径或 Actions 链接记录，保留合成数据和脱敏信息。若 Actions 检出的是合并候选，在证据中同时记 PR 源 `HEAD` 与实际被测 SHA。[合并检查规则](ARCHITECTURE.md#merge-gates)

本表的 `8b1030a + 本地改动` 指 `codex/m0-1-dependency-toolchain` 上的未提交工作树。预检使用 macOS 15.6 arm64，锁定版本 Node `24.23.0`、npm `11.21.3`。默认沙箱的 DNS 请求失败，官方资料及安装依赖通过获准的网络命令获取。

| 工作项／用例 ID | 命令或工作流 | 被测 SHA／工作树状态 | OS 与架构 | 结果或待补测原因 | 证据路径或链接 |
|---|---|---|---|---|---|
| M0-1 开工状态 | `git rev-parse --show-toplevel`、`git status --short --branch`、`git branch --show-current`、`git rev-parse --verify HEAD`、`git diff --stat HEAD`、`git switch -c codex/m0-1-dependency-toolchain` | `8b1030a` | macOS 15.6 arm64 | 通过。预期仓库根为 `/Users/sylmelody/.codex/worktrees/5463/Hadis`，从干净的分离 HEAD 创建分支 | 本页「当前工作项」 |
| M0-1 固定上游 | `curl --fail --location` 获取标签 ref、npm 发布元数据及固定 commit 的包清单和五份 schema，`shasum -a 256` 计算源码摘要 | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。ref 直接指向 `867444aa64f64a5dd69efe74a620530fa5fd37ea`，发布元数据与源码的包名、版本和 Node 要求一致，五个摘要与规格相符 | [GitHub 标签 ref](https://api.github.com/repos/earendil-works/pi/git/ref/tags/v1.8.0) · [npm 版本元数据](https://registry.npmjs.org/@earendil-works%2fpi-coding-agent/1.8.0) · [上游锁](../pi-upstream.lock.json) |
| M0-1 生成 npm 锁 | `npm install --package-lock-only --ignore-scripts --no-audit --registry=https://registry.npmjs.org` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。生成 `lockfileVersion: 3` | [package-lock.json](../package-lock.json) |
| M0-1 可复现安装 | `npm ci`，前后各跑 `shasum -a 256 package-lock.json` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。安装 128 个包，锁文件前后摘要均为 `934b350ef89ab340237fee0a88fca5061fc85d010079d021b7e93472fb0d9e21` | [package-lock.json](../package-lock.json) |
| M0-1 上游检查 | `npm run check:upstream` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。核对 Pi `1.8.0`、Electron `45.6.1`、npm SRI、已安装包及开发工具链 | [上游与工具链锁](../pi-upstream.lock.json) · [检查脚本](../scripts/check-baseline.mjs) |
| M0-1 配置检查 | `npm run check:config`、`git check-attr text -- packages/config/schemas/*.schema.json` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，退出码 `0`。五组源码快照、包内 schema 和文档条目相符。各快照的 `text` 属性均为 `unset` | [五份快照](../packages/config/schemas/) · [配置映射](CONFIG_MAPPING.md) |
| M0-1 漂移检查 | 在临时副本中重跑 `npm run check:upstream`、`npm run check:config` | `8b1030a + 本地改动` 的隔离副本 | macOS 15.6 arm64 | 通过。将 Pi 改为范围版本、修改 npm SRI、改动快照和安装包内的 schema 字节、移除文档表中的 schema 行，均以 `1` 退出并定位错误。将文档和 `.node-version` 转为 CRLF 后，两项检查均以 `0` 退出 | [检查脚本](../scripts/check-baseline.mjs) |
| M0-1 独立 Node 与 CLI | `shasum -a 256 -c` 核对 Node 归档，`otool -l` 读取 Mach-O，`node -p` 查询 `process.versions`，`node node_modules/@earendil-works/pi-coding-agent/dist/bundle/cli.js --version` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。归档摘要匹配官方清单，`minos 13.5`，Node `24.23.0`、ABI `137`、Node-API `10`，CLI `1.8.0` | [Node 发布校验清单](https://nodejs.org/dist/v24.23.0/SHASUMS256.txt) · [工具链锁](../pi-upstream.lock.json) |
| M0-1 Electron 运行时 | `node node_modules/electron/install.js`，`ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron -p` 查询 `process.versions`，`PlistBuddy` 读取 `LSMinimumSystemVersion` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。Electron `45.6.1`、Node `24.23.0`、ABI `150`、Node-API `10`、最低系统 `13.0`。zip SHA-256 `dc75a922132e76691ab5fbbbd35c57faf0f584752ceb047cdb1cd207b3711eec` 与 npm 包 `checksums.json` 相符 | [Electron v45.6.1 发行资产](https://github.com/electron/electron/releases/tag/v45.6.1) |
| M0-1 SDK 加载 | `node --input-type=module -e` 与 `ELECTRON_RUN_AS_NODE=1 ./node_modules/.bin/electron --input-type=module -e` 导入 `@earendil-works/pi-coding-agent` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过，两者输出 `typeof createAgentSession === 'function'` 的结果。默认沙箱内 Electron 另输出 `task_name_for_pid: (os/kern) failure (5)`，退出码 `0` | [Pi SDK 入口](https://github.com/earendil-works/pi/blob/867444aa64f64a5dd69efe74a620530fa5fd37ea/packages/coding-agent/src/index.ts) |
| M0-1 交付核对 | `node --check scripts/check-baseline.mjs`、`git diff --check`、`git status --short --branch --untracked-files=all` | `8b1030a + 本地改动` | macOS 15.6 arm64 | 通过。脚本语法和差异空白检查退出 `0`，Git 状态与当前工作项一致 | 本页「当前工作项」 |
| M0-1 额外运行环境 | 使用锁定版本复验安装及 ABI | `8b1030a + 本地改动` | macOS 13.5、macOS x64、Windows x64 | 未验证。当前仅有 macOS 15.6 arm64 环境 | 本页「M0-1 工具链与配置基线」 |
| M0 后续工作项 | `lint`、`typecheck`、`test:unit`、`test:contracts`、`test:e2e`、`check:traceability`、`package:smoke` | 待候选 | 依 M0 必跑检查 | 未验证。入口、原型与测试环境随对应工作项落地 | [M0 必跑检查](#m0-required-checks) |

`npm ci` 同时报告 2 项低严重度审计结果、`node-domexception@1.0.0` 弃用通知和 `protobufjs@7.6.6` 的 `allowScripts` 提示。

**新会话接续演练**　未验证。记录新会话读到的工作项、Git 状态、已验证和未验证项、下一步，以及与记录核对的结果。

## 接续提示词

> 继续 Hadis 的 M0。先从当前仓库读取根目录 `AGENTS.md` 和 `docs/M0_VALIDATION.md` 的「当前工作项」，核对 Git 分支、`HEAD` 和已有改动。读取该工作项引用的规格，复核已验证、未验证、阻塞项和下一步，保留已有改动。从记录与实际状态一致的下一步继续。每个工作项结束或发生阻塞时更新记录与证据。
