import { randomUUID } from "node:crypto";
import { type BrowserWindow, clipboard, MessageChannelMain } from "electron";
import { type TerminalEvent, type TerminalTab, terminalCommand, terminalTextLimit } from "../../../../packages/contracts/terminal.js";
import type { startCompatibilityPty } from "../../../../packages/runner/compatibility-pty.js";

type TerminalProcess = Awaited<ReturnType<typeof startCompatibilityPty>>;
type TerminalStart = Omit<TerminalTab, "id"> & {
  draft?: string;
  launch: (publish: (event: TerminalEvent) => void) => Promise<TerminalProcess>;
  assertCurrent: () => void;
};

export function terminalTabs(window: BrowserWindow, chinese: () => boolean,
  ask: (message: string, detail: string, signal?: AbortSignal) => Promise<boolean>) {
  const tabs = new Map<string, { running: () => boolean; dispose: () => Promise<void> }>();

  return {
    get running() { return [...tabs.values()].some((tab) => tab.running()); },
    async closeAll() { await Promise.allSettled([...tabs.values()].map((tab) => tab.dispose())); },

    async open({ launch, assertCurrent, draft, ...descriptor }: TerminalStart) {
      const tab = { ...descriptor, id: randomUUID() };
      const { port1, port2 } = new MessageChannelMain();
      const lifetime = new AbortController();
      let exited = false;
      let reviewing = false;
      let closing = false;
      let pendingDraft = draft;
      const publish = (event: TerminalEvent) => {
        if (event.type === "exit") exited = true;
        if (lifetime.signal.aborted) return;
        if (event.type === "output" && event.text.length > terminalTextLimit) {
          port1.postMessage({ type: "output", text: event.text.slice(-terminalTextLimit), truncated: true });
        } else port1.postMessage(event);
      };
      const notice = (english: string, chineseText: string) => publish({ type: "notice", text: chinese() ? chineseText : english });
      let child: TerminalProcess | undefined;
      let disposing: Promise<void> | undefined;
      const dispose = () => disposing ??= Promise.resolve().then(async () => {
        lifetime.abort();
        port1.close();
        try { await child?.close(); }
        finally { tabs.delete(tab.id); }
      });

      try {
        child = await launch(publish);
        const process = child;
        assertCurrent();
        tabs.set(tab.id, { running: () => !exited, dispose });
        const review = async (english: string, chineseText: string, detail: string) => {
          reviewing = true;
          try { return await ask(chinese() ? chineseText : english, detail, lifetime.signal); }
          finally { reviewing = false; }
        };

        async function handle(data: unknown) {
          if (lifetime.signal.aborted || reviewing || closing) return;
          const checked = terminalCommand.safeParse(data);
          if (!checked.success) return;
          const command = checked.data;
          if (command.action === "close") {
            if (!exited && !(await review("Close a running terminal?", "关闭运行中的终端？",
              `${tab.command}\n${tab.directory}`))) {
              notice("Terminal left open.", "终端仍然打开。");
              return;
            }
            closing = true;
            try {
              await process.close();
              publish({ type: "closed" });
            } finally { closing = false; }
            return;
          }
          if (command.action === "copy") {
            await clipboard.writeText(command.text);
            notice("Selection copied.", "已复制所选内容。");
            return;
          }
          if (exited) return;
          assertCurrent();
          if (command.action === "input") process.write(command.text);
          if (command.action === "interrupt") process.interrupt();
          if (command.action === "resize") process.resize(command.cols, command.rows);
          if (command.action === "insertShellDraft" && pendingDraft) {
            const text = pendingDraft;
            pendingDraft = undefined;
            process.write(`\x1b[200~${text}\x1b[201~`);
          }
          if (command.action === "paste") {
            const text = await clipboard.readText();
            if (!text || exited || lifetime.signal.aborted || reviewing || closing) return;
            if (text.length > terminalTextLimit || [...text].some((char) => {
              const code = char.charCodeAt(0);
              return (code < 32 && ![9, 10, 13].includes(code)) || (code >= 127 && code <= 159);
            })) {
              notice("The clipboard contains too much text or unsupported control characters.", "剪贴板文字过长或包含不支持的控制字符。");
              return;
            }
            if (/[\r\n]/.test(text) && !(await review("Paste multiple lines into the terminal?", "向终端粘贴多行内容？",
              `${tab.command}\n${tab.directory}\n\n${text}`))) {
              notice("Paste cancelled.", "已取消粘贴。");
              return;
            }
            if (exited || lifetime.signal.aborted || closing) return;
            assertCurrent();
            const normalized = text.replace(/\r\n|\n/g, "\r");
            process.write(command.bracketed ? `\x1b[200~${normalized}\x1b[201~` : normalized);
          }
        }

        port1.on("message", ({ data }) => {
          void handle(data).catch(() => notice("The terminal action could not be completed.", "终端操作未完成。"));
        });
        port1.on("close", () => { void dispose().catch(console.error); });
        port1.start();
        window.webContents.mainFrame.postMessage("hadis:compatibility-terminal", tab, [port2]);
      } catch (error) {
        port2.close();
        await dispose();
        throw error;
      }
    },
  };
}
