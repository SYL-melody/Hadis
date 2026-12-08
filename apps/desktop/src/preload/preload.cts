import electron = require("electron");
import type { DesktopBridge, DesktopState } from "../../../../packages/contracts/desktop.js";
import type { TerminalEvent, TerminalTab } from "../../../../packages/contracts/terminal.js";

const { contextBridge, ipcRenderer } = electron;

const bridge: DesktopBridge = {
  invoke(action) {
    return ipcRenderer.invoke("hadis:command", { ...action, v: 1, requestId: crypto.randomUUID() });
  },
  subscribe(listener) {
    let port: MessagePort | undefined;
    const connect = (event: Electron.IpcRendererEvent) => {
      port?.close();
      port = event.ports[0] as MessagePort | undefined;
      if (port) port.onmessage = ({ data }: MessageEvent<DesktopState>) => listener(data);
    };
    ipcRenderer.on("hadis:state-port", connect);
    ipcRenderer.send("hadis:subscribe");
    return () => {
      ipcRenderer.removeListener("hadis:state-port", connect);
      port?.close();
    };
  },
  subscribeCompatibilityTerminal(listener) {
    const ports = new Set<MessagePort>();
    const receive = (event: Electron.IpcRendererEvent, tab: TerminalTab) => {
      const port = event.ports[0] as MessagePort | undefined;
      if (!port) return;
      ports.add(port);
      const close = () => { ports.delete(port); port.close(); };
      listener({
        ...tab,
        connect(onEvent) {
          port.onmessage = ({ data }: MessageEvent<TerminalEvent>) => {
            onEvent(data);
            if (data.type === "closed") close();
          };
          return close;
        },
        send(command) {
          port.postMessage(command);
        },
      });
    };
    ipcRenderer.on("hadis:compatibility-terminal", receive);
    return () => {
      ipcRenderer.removeListener("hadis:compatibility-terminal", receive);
      for (const port of ports) port.close();
      ports.clear();
    };
  },
};

contextBridge.exposeInMainWorld("hadis", bridge);
