import electron = require("electron");
import type { DesktopBridge, DesktopState } from "../../../../packages/contracts/desktop.js";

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
};

contextBridge.exposeInMainWorld("hadis", bridge);
