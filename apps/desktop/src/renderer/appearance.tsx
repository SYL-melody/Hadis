import { type KeyboardEvent as ReactKey, useEffect, useRef, useState } from "react";
import {
  type AppearanceProfile, type AppearanceSettings, defaultUiAppearance, type GuiAction, guiActions, guiConflicts,
  type PiAppearance, type PiAppearanceReview, type UiAppearance,
} from "../../../../packages/contracts/appearance.js";
import type { DesktopAction, DesktopReply } from "../../../../packages/contracts/desktop.js";
import type { ConfigRecord, ConfigValue } from "../../../../packages/contracts/pi-config.js";
import { displayGuiChord, guiChord, piChord } from "./shortcuts.js";

const guiActionLabels = {
  palette: ["打开命令面板", "Open command palette"],
  send: ["发送消息", "Send message"],
  focusComposer: ["聚焦消息输入框", "Focus message input"],
} satisfies Record<GuiAction, [string, string]>;
const themes = { system: ["跟随系统", "System"], light: ["浅色", "Light"], dark: ["深色", "Dark"], custom: ["自定义", "Custom"] } as const;

function object(text: string): ConfigRecord | undefined {
  try {
    const value: unknown = JSON.parse(text);
    if (value && typeof value === "object" && !Array.isArray(value)) return value as ConfigRecord;
  } catch { return; }
}

function RecordKey({ title, zh, convert, capture }: {
  title: string; zh: boolean; convert(event: KeyboardEvent): string | undefined; capture(key: string): void;
}) {
  const [recording, setRecording] = useState(false);
  function record(event: ReactKey<HTMLButtonElement>) {
    if (!recording || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Tab") return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") { setRecording(false); return; }
    const key = convert(event.nativeEvent);
    if (!key) return;
    capture(key);
    setRecording(false);
  }
  return <button type="button" aria-label={title} aria-pressed={recording} onClick={() => setRecording((current) => !current)}
    onBlur={() => setRecording(false)} onKeyDown={record}>
    {recording ? zh ? "按下快捷键，Esc 取消" : "Press a shortcut, Esc to cancel" : zh ? "录制备用键" : "Record binding"}
  </button>;
}

function ThemeEditor({ pi, review, zh, change }: {
  pi: PiAppearance; review?: PiAppearanceReview; zh: boolean; change(next: Partial<PiAppearance>): void;
}) {
  const [name, setName] = useState("");
  const custom = pi.theme === "custom" ? object(pi.customTheme) : undefined;
  const vars = custom?.vars && typeof custom.vars === "object" && !Array.isArray(custom.vars) ? custom.vars : {};
  const themeColors = custom?.colors && typeof custom.colors === "object" && !Array.isArray(custom.colors) ? custom.colors : {};
  const updateCustom = (next: ConfigRecord) => change({ customTheme: `${JSON.stringify(next, null, 2)}\n` });
  const value = (input: string) => /^\d+$/.test(input) ? Number(input) : input;
  const label = (setting: typeof pi.theme) => themes[setting][zh ? 0 : 1];
  const changeVariable = (key: string, entry?: ConfigValue) => {
    if (!custom) return;
    const next = { ...vars };
    if (entry === undefined) delete next[key];
    else Object.defineProperty(next, key, { enumerable: true, configurable: true, writable: true, value: entry });
    updateCustom({ ...custom, vars: next });
  };
  return <>
    <label>{zh ? "Pi 终端主题" : "Pi terminal theme"} <select value={pi.theme}
      onChange={({ target }) => change({ theme: target.value as PiAppearance["theme"] })}>
      {(["system", "light", "dark", "custom"] as const).map((theme) => <option key={theme} value={theme}>{label(theme)}</option>)}
    </select></label>
    {pi.theme === "system" && <p>{zh ? "色板预览使用 Pi 的初始颜色，终端会应用实际系统配色。" : "The preview uses Pi’s initial colors. The running terminal applies its reported colors."}</p>}
    {pi.theme === "custom" && <>
      <label>{zh ? "主题 JSON" : "Theme JSON"} <textarea className="appearance-json" value={pi.customTheme} spellCheck={false}
        onChange={({ target }) => change({ customTheme: target.value })} /></label>
      {custom && <details className="theme-vars">
        <summary>{zh ? "颜色变量" : "Color variables"}</summary>
        {Object.entries(vars).map(([key, entry]) => <div key={key} className="action-row">
          <label>{key} <input value={String(entry)} onChange={({ target }) => changeVariable(key, value(target.value))} /></label>
          <button type="button" onClick={() => changeVariable(key)} aria-label={`${zh ? "移除变量" : "Remove variable"} ${key}`}>{zh ? "移除" : "Remove"}</button>
        </div>)}
        <div className="action-row"><input aria-label={zh ? "变量名" : "Variable name"} value={name} onChange={({ target }) => setName(target.value)} />
          <button type="button" disabled={!name.trim() || Object.hasOwn(vars, name.trim()) || Object.hasOwn(Object.prototype, name.trim())}
            onClick={() => { changeVariable(name.trim(), ""); setName(""); }}>{zh ? "新增变量" : "Add variable"}</button>
        </div>
      </details>}
    </>}
    {review?.themeErrors.length ? <ul role="alert">{review.themeErrors.map((message) => <li key={message}>{message}</li>)}</ul> : null}
    <div className="theme-swatches">
      {review?.colors.map(({ token, value: entry, hex }) => <div key={token}>
        <span className="theme-swatch" aria-hidden="true" style={{ backgroundColor: hex ?? "transparent" }} />
        <code>{token}</code>
        {custom && Object.hasOwn(themeColors, token) ? <label>
          <input aria-label={token} list="pi-theme-vars" value={String(themeColors[token])}
            onChange={({ target }) => updateCustom({ ...custom, colors: { ...themeColors, [token]: value(target.value) } })} />
          {hex && <input type="color" aria-label={`${token} ${zh ? "色板" : "color picker"}`} value={hex}
            onChange={({ target }) => updateCustom({ ...custom, colors: { ...themeColors, [token]: target.value } })} />}
        </label> : <small>{entry === "" ? zh ? "终端默认" : "Terminal default" : entry}</small>}
      </div>)}
    </div>
    <datalist id="pi-theme-vars">{Object.keys(vars).map((key) => <option key={key} value={key} />)}</datalist>
  </>;
}

function PiBindings({ pi, review, zh, change }: {
  pi: PiAppearance; review?: PiAppearanceReview; zh: boolean; change(next: Partial<PiAppearance>): void;
}) {
  const [search, setSearch] = useState("");
  const [extra, setExtra] = useState("");
  const parsed = object(pi.keybindings);
  function setAction(id: string, next?: string[]) {
    if (!parsed || Object.hasOwn(Object.prototype, id)) return;
    const current = { ...parsed };
    if (next === undefined) delete current[id];
    else Object.defineProperty(current, id, { value: next, writable: true, enumerable: true, configurable: true });
    change({ keybindings: `${JSON.stringify(current, null, 2)}\n` });
  }

  return <>
    <p>{zh ? "设置将在下次打开 Pi 兼容终端时生效。终端快捷键只在终端内处理。"
      : "Changes apply the next time you open the Pi compatibility terminal. Terminal bindings are handled inside the terminal."}</p>
    <details><summary>{zh ? "编辑 keybindings.json" : "Edit keybindings.json"}</summary>
      <textarea className="appearance-json" aria-label="keybindings.json" value={pi.keybindings} spellCheck={false}
        onChange={({ target }) => change({ keybindings: target.value })} />
    </details>
    {review?.keyErrors.length ? <ul role="alert">{review.keyErrors.map((error) => <li key={error}>{error}</li>)}</ul> : null}
    {review && review.conflicts.length > 0 && <details open>
      <summary>{zh ? "查看 Pi 快捷键冲突" : "Show Pi binding conflicts"}</summary>
      <ul>{review.conflicts.map(({ key, actions }) => <li key={key}><kbd>{key}</kbd> {actions.join(", ")}</li>)}</ul>
    </details>}
    <div className="action-row appearance-actions">
      <input type="search" aria-label={zh ? "查找 Pi 动作" : "Filter Pi actions"} value={search} onChange={({ target }) => setSearch(target.value)} />
      <input aria-label={zh ? "扩展动作 ID" : "Extension action ID"} value={extra} onChange={({ target }) => setExtra(target.value)} />
      <button type="button" disabled={!parsed || !/^[\w.-]+$/.test(extra) || Object.hasOwn(Object.prototype, extra) ||
        review?.actions.some(({ id }) => id === extra)} onClick={() => { setAction(extra, []); setSearch(extra); setExtra(""); }}>
        {zh ? "新增扩展映射" : "Add extension binding"}
      </button>
    </div>
    {parsed && !review?.keyErrors.length && <ul className="shortcut-list">
      {review?.actions.filter(({ id, description }) => `${id} ${description}`.toLowerCase().includes(search.toLowerCase())).map(({ id, keys, defaults, description }) => {
        const rawKeys = parsed[id];
        const active = Array.isArray(rawKeys) ? rawKeys as string[] : typeof rawKeys === "string" ? [rawKeys] : keys ?? defaults;
        return <li key={id}>
          <code>{id}</code> {description ? <small>{description}</small> : <small>{zh ? "扩展注册后生效" : "Available when registered by an extension"}</small>}
          <div className="action-row appearance-actions">
            {[...new Set(active)].map((key) => <button type="button" key={key} aria-label={`${zh ? "移除" : "Remove"} ${id} ${key}`}
              onClick={() => setAction(id, active.filter((entry) => entry !== key))}><kbd>{key}</kbd> ×</button>)}
            <RecordKey zh={zh} title={`${zh ? "录制" : "Record"} ${id}`} convert={piChord}
              capture={(key) => setAction(id, [...new Set([...active, key])])} />
            <button type="button" onClick={() => setAction(id, [])}>{zh ? "清除" : "Clear"}</button>
            <button type="button" onClick={() => setAction(id)}>{zh ? "恢复默认" : "Restore default"}</button>
          </div>
        </li>;
      })}
    </ul>}
  </>;
}

export function AppearancePane({ profile, zh, receive, close }: {
  profile: AppearanceProfile; zh: boolean; receive(reply: Extract<DesktopReply, { ok: true }>): void; close(): void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"ui" | "theme" | "keys">("ui");
  const [draft, setDraft] = useState<AppearanceSettings>(profile.settings);
  const [review, setReview] = useState<PiAppearanceReview>();
  const [reviewedTheme, setReviewedTheme] = useState<PiAppearance["theme"]>();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const tr = (chinese: string, english: string) => zh ? chinese : english;
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile.settings);
  const conflicts = guiConflicts(draft.ui.bindings);

  useEffect(() => { dialog.current?.showModal(); }, []);
  useEffect(() => {
    let active = true;
    const delay = window.setTimeout(() => {
      void window.hadis.invoke({ action: "previewPiAppearance", settings: draft.pi }).then((reply) => {
        if (active && reply.ok) { setReview(reply.piAppearance); setReviewedTheme(draft.pi.theme); }
      }, (cause: unknown) => { if (active) setError(String(cause)); });
    }, 120);
    return () => { active = false; window.clearTimeout(delay); };
  }, [draft.pi]);

  async function request(command: DesktopAction) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const reply = await window.hadis.invoke(command);
      if (!reply.ok) { setError(reply.error); return; }
      receive(reply);
      if (reply.appearance) { setDraft(reply.appearance.settings); setMessage(tr("已保存", "Saved")); }
      if (reply.importedPiTheme) setDraft((current) => ({ ...current, pi: { ...current.pi, theme: "custom", customTheme: reply.importedPiTheme ?? "" } }));
      if (reply.themeExported) setMessage(tr("主题已导出", "Theme exported"));
    } catch (cause) { setError(String(cause)); }
    finally { setPending(false); }
  }

  const ui = (next: Partial<UiAppearance>) => setDraft((previous) => ({ ...previous, ui: { ...previous.ui, ...next } }));
  const pi = (next: Partial<PiAppearance>) => setDraft((previous) => ({ ...previous, pi: { ...previous.pi, ...next } }));
  const keys = (action: GuiAction, next: string[]) => ui({ bindings: { ...draft.ui.bindings, [action]: next } });
  const heading = tr("外观与快捷键", "Appearance and shortcuts");
  return <dialog ref={dialog} className="session-tree-dialog appearance-dialog" aria-label={heading} onCancel={(event) => {
    event.preventDefault();
    if (!pending) close();
  }}>
    <header className="action-row"><h2>{heading}</h2><button type="button" disabled={pending} onClick={close}>{tr("关闭", "Close")}</button></header>
    <nav className="action-row" aria-label={heading}>
      {([["ui", "Hadis 界面", "Hadis interface"], ["theme", "Pi 主题", "Pi theme"], ["keys", "Pi TUI 快捷键", "Pi TUI bindings"]] as const)
        .map(([name, cn, en]) => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{tr(cn, en)}</button>)}
    </nav>
    <div className="appearance-body">
      <fieldset disabled={pending}>
        {tab === "ui" && <>
          <div className="appearance-general">
            <label>{tr("语言", "Language")} <select value={draft.ui.locale} onChange={({ target }) => ui({ locale: target.value as UiAppearance["locale"] })}>
              <option value="system">{tr("跟随系统", "System")}</option><option value="zh-CN">简体中文</option><option value="en">English</option>
            </select></label>
            <label>{tr("界面主题", "Interface theme")} <select value={draft.ui.theme} onChange={({ target }) => ui({ theme: target.value as UiAppearance["theme"] })}>
              {(["system", "light", "dark"] as const).map((theme) => <option key={theme} value={theme}>{themes[theme][zh ? 0 : 1]}</option>)}
            </select></label>
            <label>{tr("界面字号", "Interface font size")} <input type="number" min={85} max={150} step={5}
              value={Math.round(draft.ui.fontScale * 100)} onChange={({ target }) => {
                const next = target.valueAsNumber / 100;
                if (next >= 0.85 && next <= 1.5) ui({ fontScale: next });
              }} /> %</label>
            <label><input type="checkbox" checked={draft.ui.reduceMotion} onChange={({ target }) => ui({ reduceMotion: target.checked })} />
              {tr("减少动画", "Reduce motion")}</label>
          </div>
          <h3>{tr("Hadis 快捷键", "Hadis shortcuts")}</h3>
          {conflicts.length > 0 && <p role="alert">{tr("冲突或保留键（系统、菜单、编辑器）", "Conflicting or reserved keys (system, menu, editor)")} {conflicts.map(displayGuiChord).join(", ")}</p>}
          <ul className="shortcut-list">{guiActions.map((action) => {
            const label = guiActionLabels[action][zh ? 0 : 1];
            const active = draft.ui.bindings[action];
            return <li key={action}>{label}
              <div className="action-row appearance-actions">
                {active.map((key) => <button type="button" key={key} aria-label={`${tr("移除", "Remove")} ${label} ${displayGuiChord(key)}`}
                  onClick={() => keys(action, active.filter((entry) => entry !== key))}><kbd>{displayGuiChord(key)}</kbd> ×</button>)}
                <RecordKey title={`${tr("录制", "Record")} ${label}`} zh={zh} convert={guiChord}
                  capture={(key) => { if (active.length < 6) keys(action, [...new Set([...active, key])]); }} />
                <button type="button" onClick={() => keys(action, [])}>{tr("清除", "Clear")}</button>
                <button type="button" onClick={() => keys(action, defaultUiAppearance.bindings[action])}>{tr("恢复默认", "Restore default")}</button>
              </div>
            </li>;
          })}</ul>
        </>}
        {tab === "theme" && <>
          <div className="action-row appearance-actions">
            <button type="button" onClick={() => void request({ action: "importPiTheme" })}>{tr("导入主题 JSON", "Import theme JSON")}</button>
            <button type="button" disabled={dirty || draft.pi.theme === "system"} onClick={() => void request({ action: "exportPiTheme", revision: profile.revision })}>
              {tr("导出已保存主题", "Export saved theme")}</button>
            {draft.pi.theme !== "system" && draft.pi.theme !== "custom" && reviewedTheme === draft.pi.theme && review?.themeJson &&
              <button type="button" onClick={() => {
                const source = object(review.themeJson);
                if (source) pi({ theme: "custom", customTheme: `${JSON.stringify({ ...source, name: `Hadis ${draft.pi.theme}` }, null, 2)}\n` });
              }}>{tr("从此主题创建", "Create from this theme")}</button>}
          </div>
          <ThemeEditor pi={draft.pi} review={review} zh={zh} change={pi} />
        </>}
        {tab === "keys" && <PiBindings pi={draft.pi} review={review} zh={zh} change={pi} />}
      </fieldset>
    </div>
    {error && <p role="alert">{error}</p>}
    <footer className="action-row"><output aria-live="polite">{message}</output>
      <button type="button" className="primary" disabled={pending || !dirty || conflicts.length > 0}
        onClick={() => void request({ action: "saveAppearance", revision: profile.revision, settings: draft })}>{tr("保存外观与快捷键", "Save appearance and shortcuts")}</button>
    </footer>
  </dialog>;
}
