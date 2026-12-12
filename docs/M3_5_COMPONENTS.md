# Hadis 基础组件 · 纸白与松绿 A 1.0

[正式设计确认](M3_5_VALIDATION.md#design-review) · [组件入口](../apps/desktop/src/renderer/ui/index.ts) · [预览示例](../tests/ui/studio.tsx) · [复验与证据](evidence/m3-5/components/README.md) · [迁移台账](evidence/m3-5/migration.tsv)

## 本地预览

在仓库根目录使用锁定工具链和已安装的项目依赖运行 `npm run preview:ui`。用本机 Chrome 直接打开输出的 `test-results/m3-5/preview/index.html`。这个单文件可离线打开，无需本地服务。示例和输入只存在于页面内存，刷新重置。只使用示例数据。组件没有独立的应用菜单、模拟窗口圆点或产品内预览开关。

1. 从「工具与审批」开始，展开「已读取」，对照目录、目标、影响和增删行。尝试拒绝、允许一次与重置。切到「目标变化」或「提交失败」再决定，观察输入保留、旧按钮消失及重新预览。决定计数只属于样例，磁盘不会变化。
2. 「按钮与输入」可尝试键盘焦点、图标提示、置顶状态、失败恢复、多行自动增高和换行。「菜单与弹层」用右键、Shift + F10、方向键、Tab 和 Esc。确认框默认聚焦关闭。
3. 「导航与设置」切换通用与会话、用户与项目。「反馈与状态」显示通知、重试和空状态恢复。「视觉规范」展示色板、字号、间距、标志及图标。
4. 顶栏选择明暗或跟随系统，切换中英文。显示选项提供字号和减少动画，最右按钮限制到 680×560。也可直接调整浏览器，宽度 ≤850 px 时左上角菜单提供全部分组。单文件只演示组件，不读写真实设置、会话、模型或凭据。

## 在 Renderer 中使用

沿用 React 19.3.1、TypeScript 5.9.3、Vite 8.4.1。以有作用域的 CSS 变量、原生表单控件、dialog 和 Popover API 实现。项目已有外观 DTO 和构建链路。Tailwind CSS 需增加样式编译与全局重置协调，shadcn/ui 会引入另一套组件约定与上游维护，Lucide 与现有已确认线性图形重叠。直接复用自绘 H 和图标几何，未引入这些依赖、字体或远程资源。锁文件不变，新增依赖体积为零。组件和 CSS 由使用页面显式引入。2B 交付时正式应用尚无引用。UI-03 已接入[主窗口与工作台](../apps/desktop/src/renderer/workbench.tsx)，外观作用域与原有对话、终端和专业页隔离。详见[两层产品回归](evidence/m3-5/workbench/README.md)。独立 Vite 任务从 tests/ui 引入相同组件，构建输出和测试依赖均在发行范围外。

以下示例位于 `apps/desktop/src/renderer/`，作用域从 Theme 开始。调用者传入已经解析的语言、现有外观值和动作。主题变化不得刷新会话或按语言重建组件树。

```tsx
import { Theme, Panel, Setting, Switch } from "./ui/index.js";
import "./ui/ui.css";

<Theme locale={locale} theme={ui.theme} fontScale={ui.fontScale} reduceMotion={ui.reduceMotion}>
  <Panel title={labels.appearance}>
    <Setting title={labels.motion} description={labels.motionHelp} source={sourceLabel}>
      <Switch hiddenLabel label={labels.motion} checked={draft.reduceMotion}
        onChange={event => updateDraft(event.target.checked)} />
    </Setting>
  </Panel>
</Theme>
```

| 模块 | 导出和使用 |
|---|---|
| [主题](../apps/desktop/src/renderer/ui/theme.tsx)与[图形](../apps/desktop/src/renderer/ui/icons.tsx) | Theme 接收 zh-CN 或 en、light/dark/system、0.85–1.5 倍字号与 reduceMotion。useLabels 按语言取通用标签。Mark 配合可读的 Hadis 名称，Icon 用 Glyph 索引，纯装饰图形不单独朗读 |
| [操作与输入](../apps/desktop/src/renderer/ui/controls.tsx) | Button 的 kind 为 primary、secondary、text 或 danger。IconButton 必传 label，Tooltip 处理悬停和焦点，Shortcut 只展示键位。disabledReason 说明原因，busy 阻止触发，failure 提示失败，恢复动作由调用者提供。按钮默认 type=button。表单提交仍需业务端校验 |
| 表单 | Input、Search、TextArea、Select、Checkbox、Radio、Switch 传 label，需要时 hiddenLabel。error、hint、busy、disabledReason 绑定反馈。TextArea 仅在显式传 onSubmitLine 时处理普通回车，避开选词、组合键及连续重复。实际发送、草稿隔离与防重归会话层 |
| 导航 | Tabs 以 value、items、onChange 控制，支持方向键、Home、End。Segmented 使用原生单选组。List 配合 NavItem、SessionItem 传 current、onSelect，长标题保留完整名称 |
| [弹层](../apps/desktop/src/renderer/ui/overlays.tsx) | Menu、Dropdown、ContextMenu 接收 label 和 items，每项有 label、action，可标注快捷键、图标、不可用原因或危险性。Popover 承载非模态内容。Dialog、Drawer、Confirm 由 open/onClose 控制，确认由 onConfirm 单独触发，关闭不得等同授权 |
| [结构与反馈](../apps/desktop/src/renderer/ui/patterns.tsx) | Card、Panel、Setting 展示分组、来源及控件。Badge、Status、Notice、ErrorNotice、Toast 同时用文字与语义标记表达状态。Spinner、Progress、Skeleton 和 EmptyState 表达等待、进度与下一步。错误与通知由宿主决定恢复和关闭时机 |
| 工具与文件 | ToolCall 的 summary、target、state 和详情分开，原生 details 支持键盘。FileReview 传不可变 requestId、file、target、mode、impact、完整 ChangeLine 数组。仅 pending 可传 onDecide，返回请求标识及 approve 或 reject，busy、expired、rejected、error、approved 不呈现决策按钮。已授权不代表已执行 |

文件审批当前仍由主进程原有弹窗独占。UI-04 迁移时，同一请求在任意时刻只允许一个决策入口。主进程负责唯一请求、目标内容与权限绑定、过期、撤销、重放防护、写前复核和审计。展示层的防重复点击仅作用于当前组件实例。遇到失败、目标变化、取消或重连，旧请求不得再次开放，重新预览须由宿主签发新的请求。保持受控 Shell 关闭条件、IPC 校验与技术信息保真。

## 视觉约定

以 [ui.css](../apps/desktop/src/renderer/ui/ui.css) 的 `--hd-*` 为准。使用系统字体，标题 25/20、正文 14、说明 13/12 px，默认行高 1.55，正文 400、操作 500、标题 600。路径、差异和命令使用系统等宽。常规间距 4、8、12、16、24、32 px，按钮最小高 34 px，圆角 8 px，审批卡圆角 13 px。常用线性图标 15、17、18 px。浮层使用阴影，正文区用分隔线。2 px 焦点轮廓，140 ms 短过渡，系统或用户减少动画时关闭。

| 语义 | 浅色 | 深色 |
|---|---|---|
| 画布 / 面板 / 导航 | #fff / #fff / #f4f5f3 | #1b1e1e / #232827 / #141817 |
| 正文 / 辅助 | #202623 / #606b66 | #eff3f0 / #a3afa9 |
| 品牌 / 主操作 | #176552 / #165e4d | #95d7bc / #226d57 |
| 悬停 / 选中 / 分隔 | #ecefeb / #e1ede7 / #e5e7e3 | #2a302e / #243d34 / #323936 |
| 成功 / 警告 / 错误 | #22734b / #905614 / #ad352c | #8fdab1 / #ffd38a / #ffa399 |
| 差异添加 / 删除背景 | #edf8f1 / #fff1ee | #20392f / #382625 |

辅助文字稍微加深，保证小号文字清晰。可变字号时按钮和审批操作允许换行，长代码仅在差异区滚动。首次接入旧页面时复核既有全局 CSS、真实标题栏占用、对话框焦点和键位冲突。按[后续各页验收](M3_5_VALIDATION.md#work-items)执行。
