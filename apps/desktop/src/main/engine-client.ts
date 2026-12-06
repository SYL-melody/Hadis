import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { utilityProcess } from "electron";
import {
  type DesktopReply,
  type DesktopState,
  type EngineMessage,
  type EngineRequest,
  initialState,
} from "../../../../packages/contracts/desktop.js";

type Command<T = EngineRequest> = T extends { v: 1; id: string } ? Omit<T, "v" | "id"> : never;

export class EngineClient {
  private readonly process: ReturnType<typeof utilityProcess.fork>;
  private readonly ready: Promise<boolean>;
  private readonly pending = new Map<string, (reply: DesktopReply) => void>();
  private available = true;
  private unavailableReason = "The Hadis Engine stopped. Restart Hadis to restore a saved session.";
  state: DesktopState;

  constructor(
    dataDir: string,
    endpoint: string,
    private readonly publish: (state: DesktopState) => void,
  ) {
    this.state = initialState(Boolean(endpoint));
    const env: Record<string, string> = {};
    for (const key of ["SystemRoot", "WINDIR", "TEMP", "TMP", "TMPDIR", "LANG", "LC_ALL"]) {
      const value = process.env[key];
      if (value !== undefined) env[key] = value;
    }
    this.process = utilityProcess.fork(join(import.meta.dirname, "../engine/entry.js"), [dataDir, endpoint], {
      serviceName: "Hadis Agent Engine",
      cwd: dataDir,
      env: { ...env, PI_CODING_AGENT_DIR: join(dataDir, "pi-agent") },
      stdio: "pipe",
    });
    const handshake = Promise.withResolvers<boolean>();
    this.ready = handshake.promise;
    const handshakeTimeout = setTimeout(() => {
      this.unavailableReason = "The Hadis Engine did not start. Restart Hadis to restore a saved session.";
      handshake.resolve(false);
      this.process.kill();
    }, 10_000);
    // Drain diagnostics without placing arbitrary child output on the renderer's event channel.
    this.process.stdout?.resume();
    this.process.stderr?.resume();
    this.process.on("message", (message: EngineMessage) => {
      if (message?.kind === "hello") {
        clearTimeout(handshakeTimeout);
        if (message.v === 1) {
          handshake.resolve(true);
        } else {
          this.unavailableReason = "The Hadis Engine protocol is incompatible. Rebuild and restart Hadis.";
          handshake.resolve(false);
          this.process.kill();
        }
        return;
      }
      if (message?.v !== 1) return;
      if (message.kind === "state") {
        if (message.state.revision <= this.state.revision) return;
        this.state = message.state;
        this.publish(this.state);
      } else if (message.kind === "reply") {
        const resolve = this.pending.get(message.id);
        this.pending.delete(message.id);
        resolve?.(message.reply);
      }
    });
    this.process.on("exit", () => {
      clearTimeout(handshakeTimeout);
      handshake.resolve(false);
      this.available = false;
      const error = this.unavailableReason;
      for (const resolve of this.pending.values()) resolve({ ok: false, error });
      this.pending.clear();
      this.state = {
        ...this.state,
        revision: this.state.revision + 1,
        status: "idle",
        runId: null,
        error,
        lastRun: this.state.runId ? "failed" : this.state.lastRun,
        streamingText: "",
        modelConfigured: false,
      };
      this.publish(this.state);
    });
  }

  async send(command: Command): Promise<DesktopReply> {
    if (!(await this.ready) || !this.available) return { ok: false, error: this.unavailableReason };
    const id = randomUUID();
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      try {
        this.process.postMessage({ ...command, v: 1, id });
      } catch {
        this.pending.delete(id);
        resolve({ ok: false, error: "The Hadis Engine could not receive the request." });
      }
    });
  }

  async close(): Promise<void> {
    const forceStop = setTimeout(() => this.process.kill(), 2500);
    try {
      await this.send({ kind: "close" });
    } finally {
      clearTimeout(forceStop);
      this.process.kill();
    }
  }
}
