# UI-02 · 2B 组件与回归证据

[已批准 A 1.0](../../../M3_5_VALIDATION.md#design-review) · [使用说明](../../../M3_5_COMPONENTS.md) · [逐入口追踪](../../../M3_5_UI_TRACE.md#entries)

本机 macOS 15.6 (24G84) arm64。使用 Node 24.23.0、npm 11.21.3、Electron 45.6.1、Pi 1.8.0。下文相对本机 `test-results/m3-5/M3.5-2B/<完整被测 SHA>/`。每次使用新批次，原始数据留在本机。

## 开发过程与首次通过

- `1ebc4a1` 加开发中改动。初检纠正键盘焦点可达性和语义标记，预览类型检查缺少 ReactNode 类型导入时补回。运行 `npm run test:ui -- lab-01`，全部交互后发现新弹层获取焦点时同步打开提示层的浏览器异常。提示改为可取消的延迟显示，增加真实 tooltip 断言。lab-02 通过。加入原稿对照后，lab-03 的独占页面不能再开第二页，改用独立离线上下文。lab-04 检出审批卡圆角与原稿相差 1 px，按原稿改为 13 px，补齐矮窗布局。lab-05 通过并收紧高度差断言。失败图和检查结果见各批次 manifest.json、visual/components/failed.png。
- `c676b25ac68a4c60df98dc48bd0fd0219d6dc526163446dd531a158fcef6b829` 干净候选执行 `npm run test:ui -- component-01` 通过。[首批组件索引](component-01.json)记录 HTML、截图及并排对照图的 SHA-256。脚本每次都构建与正式组件同源的独立预览。
- `b57ce142ced12b0d1b82891e1e6ab2d40572433316c841d98cec07dbcbd068f4` 为产品与追踪回归候选。开发失败、修正和复测日志在其 `review-01/`。临时副本首次缺少上游锁文件，补齐复制的锁和版本输入。独立复核接收记录时，源码目录另含 P05、P08 等场景，按 P-A11 文件名筛选后与用例清单逐一核对。所有额外证据保留。
- 同一候选 `npm run test:ui -- visual-01` 通过。与 component-01 对比，独立 HTML 字节相同。57 张场景及 16 张对照图中 67 张逐字节相同，6 张存在每图最多 17 个颜色通道值的细微差异，最大差值 7/255。8 组卡片几何与关键色一致，未替换基准图。见 `source-01/source/visual-repeat.log`。
- 复看发现设置示例的分段控件横向拉伸，减少动画开关未参与示例保存。后续仅优化预览和补充测试，新增按用户、项目区分草稿、继承和放弃的断言。未迁移 P08。

## 2026-12-13 复验

### 组件预览

最终预览取自 `54612122b7b153ede1766e3ade2bdce8beb4112803ac28c77925c8f9c0af87ee`，仅调整了独立演示、测试和说明，正式 React 组件自 `c676b25` 起一致。执行 `npm run test:ui -- preview-02`，Playwright 驱动本机离线 Chrome 158.0.8127.109，全部通过。[摘要索引](preview-02.json)与 `preview-02/manifest.json` 一致。HTML 的 SHA-256 为 `87f6e66f875346492014cbb1effb3c955052678a8c361dfa619e31663c627216`。

- 直接打开 `preview-02/index.html` 操作，打开 `preview-02/comparison.html` 对照。重新执行 `npm run preview:ui` 可在 `test-results/m3-5/preview/index.html` 得到相同单文件。复跑 `npm run test:ui -- <新批次>` 使用不同的目录。
- 核对工具与审批、按钮与输入、菜单与弹层、导航与设置、反馈与状态、视觉规范。中文和英文、浅色和深色、1040×760 和 680×560 共 48 张基础截图，另有 9 张拒绝、失效、失败、长行、菜单、确认框、弹窗、抽屉和 2 倍缩放图，共 57 张。见 `preview-02/visual/components/`。
- `preview-02/visual/diff/` 的 8 组原型与 React 审批卡，五行差异、底色、边框色、主按钮色、高 34 px 及卡片圆角 13 px 均匹配。标准窗口原稿和实际高 240.53 / 240.69 px，最小窗口 197.98 / 198.14 px。因行高与字体度量存在不足 1 px 的差异。其余页面为组件分组演示，不能视为整个工作台的对照。
- 通过焦点可见与归还、菜单方向键、右键、Shift + F10、Tab 约束、Esc、可访问名称、禁用原因、单次点击保护、过期无按钮、拒绝与失败恢复、选词事件模拟、换行、自动增高、草稿、用户与项目示例继承与放弃、系统主题切换模拟、150% 英文字号与局部滚动。未接真实审批。实体中文输入法、VoiceOver、Retina 实屏及系统窗口操作仍未验证，需迁移后实机操作。

### 追踪及检查

最终追踪候选 `ae248188e963ff13bc93413810076ad638e9e46338709701111e5f7b678dca67`。目录 `checks-01/` 中 `status.tsv` 与逐命令日志记录 `npm run lint`、`npm run typecheck`、`npm run check:upstream`、`npm run check:config`、`npm run check:traceability`、`npm run test:unit`（45/45）、`npm run preview:ui` 通过。预览与 preview-02 用 cmp 确认相同。文档检查遍历 21 个 Markdown 文件，560 处本地引用均能定位。用 git diff 核对 `b57ce14` 至该提交的变动仅涉及预览、测试、追踪与文档，见 `delta.log`。产品、锁文件、打包、原型和原 CI 无变化。

`node --test tests/ci/ui-trace.test.mjs` 在临时副本中逐次恢复原文件，再运行真实追踪入口。完整副本和恢复后均返回 0。9 个反例各返回 1 并匹配预期诊断，见上述单测日志及 `5461212` 目录的 `final-01/drills.log`。

| 破坏项 | 被拒原因 |
|---|---|
| 删除 UI-04 | UI-01 至 UI-08 顺序与完整性不符 |
| 删除 UI1-0001 的目标 | 目标为空 |
| 删除 CFG-0088 | 缺少映射 |
| 静态 UI1-0001 改已验收 | 缺少产品证据 |
| 重复 BR-015 | 稳定编号重复 |
| UI1-0002 使用组件报告 | 证据层错误 |
| 删除冻结配置表首行 | 基线摘要不符 |
| 将 UI-08 提前记为已验收 | 缺少独立的阶段验收 |
| 替换预览结果，缺少分作用域恢复 | 缺少 UI-02 实测断言 |

### 正式产品源码与独立安装

正式组件未接入工作台。以下复验既有产品是否回归、预览是否隔离。M3.5-8 仍须对全部已迁移页面重新运行源码和 DMG 矩阵。

| 候选 `b57ce14` 的子目录 | 命令和实测 |
|---|---|
| `source-01/source/` | 环境和变量见 `environment.log`、[隔离约定](../README.md#run)。按 `status.tsv` 的顺序执行 lint、typecheck、上游、配置、追踪、单元 44/44（当时含 8 个反例）、合约 52/52、test:mcp-platform 1/1、`npm run test:e2e -- --output "$out/electron"` 62/62。均通过，Playwright 跳过、意外、重试均为 0 |
| `source-01/source/m0-4/platform/darwin-arm64/` | 真实 Keychain 封存和重启解封，受控路径明文匹配 0，安全存储不可用时关闭连接，跨进程刷新互斥通过。P-A04 的源码及安装版 observations.json 复核解封后的原始 SHA-256 与恢复值相同 |
| `dmg-01/checkout/` | 从同一干净提交创建独立本地副本，使用锁定 Node 归档，`HADIS_PACKAGE_STAGE=m2`，P06、P09、P10、P13、P14 五个 HADIS_REQUIRE 开关均为 true。运行 `npm run package:mac`，在 `release/m2/darwin-arm64/` 执行 `shasum -a 256 -c SHA256SUMS`，DMG、ZIP 均通过。核对源码和包内渲染资产 16/16 同摘要，预览文件、测试目录、原型与样例未打包。见 `dmg-01/bundle-scan.log` |
| `dmg-01/installed/` | 同样开关下运行 `npm run package:smoke`。只读挂载、复制到临时应用目录、卸载后启动，无全局 Node 或 npm。独立冒烟 1/1、安装桌面 46/46，无跳过或重试。实际 Keychain 可用、非模拟、往返成功（51 字节密文）。内置 Node、npm、Pi 1.8.0、PTY、会话恢复和临时会话检查均通过。见 `run.log`、`darwin-arm64/installed-smoke.json` 及其同级 `desktop/e2e-report.json` |
| `review-01/receiver-all.log` | 逐组读取源码 `pa11/{contracts,e2e}/darwin-arm64/` 与安装版 `desktop/pa11/e2e/darwin-arm64/`。合约 P-A11.1–7 及重载前对照 8 组，源码和安装的 P-A11.1–3 各带重载前对照共 8 组。16 组的初始和回传请求身份各一次，获准 AGENTS 与 APPEND 标记各一次，重载替换旧值，关闭披露时均为零。read 必填 path，16 个不同调用 ID 对应下一请求，15 组返回实际合成文件内容，1 组越界拒绝无内容泄漏 |
| `source-01/source/hooks.json`、两套桌面的 `packages.json` | `node tests/support/m3-lifecycle.mjs <rpc> <新文件>` 与合约合计覆盖 41 个扩展事件。按独立 HOME 与本地注册表执行 `node tests/support/m3-package-lifecycle.mjs <electron> <新文件>` 两次，拒绝无请求，暂存禁脚本，用户、临时版本和更新对照通过 |

安装产物留在上述副本的 `release/m2/darwin-arm64/`，为内部测试版。仍沿用原应用图标及本地临时签名，未做发布签名和公证。

| 文件或证据 | SHA-256 |
|---|---|
| Hadis-0.0.0-macos-arm64.dmg | `2ea961f2fa39c6716e46ecaedd40b5acc4f49bfc70655c11f06104b7705591f2` |
| Hadis-0.0.0-macos-arm64.zip | `3cc18d11ba8e43cf9ffeb31eb8819900454e465b15e05d780c209d79221f49ad` |
| 源码 e2e-report.json | `1fcf773736d6b9f86356868e262ff2a3826ab6906ecfe1999384524263c15c6b` |
| installed-smoke.json | `cb7e35c9a4b9a2ddec258dc851f9d39a15e84ac3ec29a2d7f6e61f9b6255a204` |
| 安装版 e2e-report.json | `b62786f5868573a1204ea28d323ef083fe4c9ed2d0433bbd9fbfec62333e9a70` |
| receiver-all.log | `55823353174193e6823f21b46a4645bbea58a4c1c6a292cae2282d242501feb9` |

Intel macOS、Windows x64、DPAPI、远程 CI 本轮均未验证。旧 PR 失败及跨平台要求不变。
