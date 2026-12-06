import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { useEffect, useRef, useState } from "react";
import type { CompatibilityTerminal } from "../../../../packages/contracts/terminal.js";
import "@xterm/xterm/css/xterm.css";

export function CompatibilityTerminalPane({ connection, label, closeLabel, exitLabel, onClose }: {
  connection: CompatibilityTerminal;
  label: string;
  closeLabel: string;
  exitLabel: string;
  onClose: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [exit, setExit] = useState<number>();

  useEffect(() => {
    if (!container.current) return;
    const element = container.current;
    const terminal = new Terminal({ screenReaderMode: true, scrollback: 2000, fontSize: 13 });
    const fit = new FitAddon();
    terminal.loadAddon(fit);
    terminal.open(element);
    const input = terminal.onData((text) => connection.send({ action: "input", text }));
    const resize = terminal.onResize(({ cols, rows }) => connection.send({ action: "resize", cols, rows }));
    const disconnect = connection.connect((event) => {
      if (event.type === "output") terminal.write(event.text);
      else setExit(event.code);
    });
    const observer = new ResizeObserver(() => fit.fit());
    observer.observe(element);
    fit.fit();
    terminal.focus();
    return () => {
      observer.disconnect();
      disconnect();
      input.dispose();
      resize.dispose();
      terminal.dispose();
    };
  }, [connection]);

  return (
    <main className="compatibility-terminal" aria-label={label}>
      <header className="conversation-header">
        <span>{label}</span>
        {exit !== undefined && <output data-testid="compatibility-exit" data-code={exit}>{exitLabel} {exit}</output>}
        <button type="button" onClick={() => { connection.send({ action: "close" }); onClose(); }}>
          {closeLabel}
        </button>
      </header>
      <div className="compatibility-screen" data-testid="compatibility-screen" ref={container} />
    </main>
  );
}
