import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { useEffect, useRef, useState } from "react";
import type { CompatibilityTerminal } from "../../../../packages/contracts/terminal.js";
import "@xterm/xterm/css/xterm.css";

const scrollback = 2000;

export function CompatibilityTerminalPane({ connection, visible, zh, onExit, onClose }: {
  connection: CompatibilityTerminal;
  visible: boolean;
  zh: boolean;
  onExit: (id: string) => void;
  onClose: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const view = useRef<{ terminal: Terminal; fit: FitAddon }>(undefined);
  const [exit, setExit] = useState<{ code: number; signal?: number }>();
  const [selection, setSelection] = useState(false);
  const [notice, setNotice] = useState("");
  const [truncated, setTruncated] = useState(false);
  const [draftInserted, setDraftInserted] = useState(false);
  const [draftReady, setDraftReady] = useState(false);

  function copy(terminal: Terminal) {
    const text = terminal.getSelection();
    if (text) connection.send({ action: "copy", text });
  }

  function paste(terminal: Terminal) {
    terminal.focus();
    connection.send({ action: "paste", bracketed: terminal.modes.bracketedPasteMode });
  }

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const terminal = new Terminal({ screenReaderMode: true, scrollback, fontSize: 13 });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(element);
    view.current = { terminal, fit };
    const input = terminal.onData((text) => connection.send({ action: "input", text }));
    const resize = terminal.onResize(({ cols, rows }) => connection.send({ action: "resize", cols, rows }));
    const selected = terminal.onSelectionChange(() => setSelection(terminal.hasSelection()));
    const output = terminal.onWriteParsed(() => {
      if (terminal.buffer.active.baseY >= scrollback) setTruncated(true);
      if ((connection.shellDraft || connection.nativeDraft) && terminal.modes.bracketedPasteMode) setDraftReady(true);
    });
    const osc = [8, 9, 52, 7501, 7577].map((id) => terminal.parser.registerOscHandler(id, () => true));
    const onCopy = (event: ClipboardEvent) => {
      if (!terminal.hasSelection()) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      connection.send({ action: "copy", text: terminal.getSelection() });
    };
    const onPaste = (event: ClipboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      connection.send({ action: "paste", bracketed: terminal.modes.bracketedPasteMode });
    };
    terminal.attachCustomKeyEventHandler((event) => {
      if (event.type === "keydown" && event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        terminal.selectAll();
        return false;
      }
      return true;
    });
    element.addEventListener("copy", onCopy, true);
    element.addEventListener("paste", onPaste, true);
    const disconnect = connection.connect((event) => {
      switch (event.type) {
        case "output":
          terminal.write(event.text);
          if (event.truncated) setTruncated(true);
          break;
        case "notice": setNotice(event.text); break;
        case "exit": setExit({ code: event.code, signal: event.signal }); onExit(connection.id); break;
        case "closed": onClose(connection.id); break;
      }
    });
    const observer = new ResizeObserver(() => { if (element.clientWidth && element.clientHeight) fit.fit(); });
    observer.observe(element);
    return () => {
      view.current = undefined;
      observer.disconnect();
      element.removeEventListener("copy", onCopy, true);
      element.removeEventListener("paste", onPaste, true);
      disconnect();
      for (const handler of [input, resize, selected, output, ...osc]) handler.dispose();
      terminal.dispose();
    };
  }, [connection, onClose, onExit]);

  useEffect(() => {
    if (visible) {
      view.current?.fit.fit();
      view.current?.terminal.focus();
    }
  }, [visible]);

  return (
    <main className="compatibility-terminal" aria-label={connection.command} hidden={!visible}>
      <header className="conversation-header terminal-header">
        <span>{zh ? "Pi 兼容模式" : "Pi compatibility mode"} · {connection.command} · {zh ? "本机账户权限" : "Local account permissions"}</span>
        <span className="terminal-directory" title={connection.directory}>{connection.directory}</span>
        {exit && <output data-testid="compatibility-exit" data-code={exit.code} data-signal={exit.signal || undefined}>
          {exit.signal ? (zh ? "终止信号" : "Termination signal") : (zh ? "退出状态" : "Exit status")} {exit.signal || exit.code}
        </output>}
        {truncated && <span>{zh ? "部分输出已截断" : "Some output was truncated"}</span>}
        <details className="terminal-capabilities">
          <summary>{zh ? "终端能力" : "Terminal capabilities"}</summary>
          <small>{zh ? "滚轮、滚动条、复制和 ANSI 真彩色可用。图片协议不可用。已屏蔽 OSC 8、9、52、7501、7577。"
            : "Wheel, scrollbar, copy and ANSI true color are available. Image protocols are unavailable. OSC 8, 9, 52, 7501 and 7577 are blocked."}</small>
        </details>
        {(connection.shellDraft || connection.nativeDraft) && <div className="action-row">
          <span>{connection.nativeDraft ? `Pi · ${connection.nativeDraft}` : connection.shellDraft?.excludeFromContext
            ? (zh ? "命令输出不发给模型" : "Command output stays out of model context")
            : (zh ? "命令输出会发给模型" : "Command output enters model context")}</span>
          <button data-testid={connection.nativeDraft ? "insert-pi-draft" : "insert-shell-draft"} type="button" disabled={!draftReady || draftInserted || exit !== undefined} onClick={() => {
            view.current?.terminal.focus();
            connection.send({ action: "insertShellDraft" });
            setDraftInserted(true);
          }}>{zh ? "插入已审核命令" : "Insert reviewed command"}</button>
          <small>{zh ? "在 Pi 的输入框中检查命令，再按 Enter 执行。" : "Check the command in Pi's input, then press Enter to run it."}</small>
        </div>}
        <div className="action-row">
          <button type="button" disabled={!selection} onClick={() => { if (view.current) copy(view.current.terminal); }}>{zh ? "复制" : "Copy"}</button>
          <button type="button" disabled={exit !== undefined} onClick={() => { if (view.current) paste(view.current.terminal); }}>{zh ? "粘贴" : "Paste"}</button>
          <button type="button" onClick={() => { view.current?.terminal.clear(); view.current?.terminal.focus(); }}>{zh ? "清屏" : "Clear screen"}</button>
          <button type="button" disabled={exit !== undefined} onClick={() => {
            connection.send({ action: "interrupt" }); view.current?.terminal.focus();
          }}>{zh ? "中断" : "Interrupt"}</button>
          <button type="button" onClick={() => connection.send({ action: "close" })}>{zh ? "关闭终端" : "Close terminal"}</button>
        </div>
        {notice && <output className="terminal-notice">{notice}</output>}
      </header>
      <div className="compatibility-screen" data-testid="compatibility-screen" ref={container} />
    </main>
  );
}
