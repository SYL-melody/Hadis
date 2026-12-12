import { createHash, randomUUID } from "node:crypto";
import { lstatSync, realpathSync, unlinkSync } from "node:fs";
import { userInfo } from "node:os";
import { dirname, join, resolve } from "node:path";
import { type BrowserWindow, clipboard, dialog } from "electron";
import { type AutomationAction, type AutomationView, runDraft } from "../../../../packages/contracts/automation.js";
import type { PermissionResult } from "../../../../packages/contracts/permissions.js";
import { example, suspicious } from "../../../../packages/contracts/native-arguments.js";
import type { PiCliHost } from "../../../../packages/pi-adapter/cli-runtime.js";
import {
  fallbackModel,
  launchPlan,
  targetRevision,
  validateDestination,
} from "../../../../packages/pi-adapter/native-launch.js";
import { privateDirectory, readPrivateFile, writePrivateFile } from "../../../../packages/policy/private-files.js";
import { startPty } from "../../../../packages/runner/compatibility-pty.js";
import { type Pipe, nativePipe } from "../../../../packages/runner/native-pipe.js";
import { cliTarget, installCli } from "../../../../packages/runner/user-cli.js";
import { systemMcpKeySealer } from "./mcp-platform-storage.js";
import type { terminalTabs } from "./terminal-tabs.js";

interface Host {
  dataDir: string;
  piHost: PiCliHost;
  endpoint: string;
  window: BrowserWindow;
  signal: AbortSignal;
  zh: () => boolean;
  terminals: ReturnType<typeof terminalTabs>;
  scope: (id: string) => { workspace: { root: string }; assertCurrent: () => void };
  ask: (message: string, detail: string, signal: AbortSignal) => Promise<boolean>;
  audit: (id: string, result: PermissionResult) => void;
}
const hash = (b?: Buffer) => (b ? createHash("sha256").update(b).digest("hex") : "");
const markerId = (file: string) => readPrivateFile(file, 128)?.toString();
export function automationCommands(host: Host) {
  let session: { workspaceId: string; cwd: string; pipe: Pipe; draft: ReturnType<typeof runDraft.parse> } | undefined;
  let installing: AbortController | undefined;
  const storage = systemMcpKeySealer();
  const tr = (a: string, b: string) => (host.zh() ? a : b);
  return {
    get running() {
      return Boolean(session?.pipe.running || installing);
    },
    async close() {
      installing?.abort();
      await session?.pipe.stop();
    },
    async handle(workspaceId: string, op: AutomationAction): Promise<AutomationView> {
      const active = session?.workspaceId === workspaceId ? session : undefined;
      if (op.kind === "stop" || op.kind === "finish") {
        if (!active || active.pipe.id !== op.id) throw new Error("Unknown native run.");
        await active.pipe.stop(op.kind === "finish");
      }
      const { workspace, assertCurrent } = host.scope(workspaceId);
      const base = privateDirectory(join(host.dataDir, "automation", workspaceId));
      const profile = privateDirectory(join(base, "agent"));
      const path = join(base, "run.sealed");
      const receipt = join(base, "pending");
      const saved = () => readPrivateFile(path, 2 * 1024 * 1024);
      const view: AutomationView = {
        profile,
        owner: userInfo().username,
        node: host.piHost.resourcesDirectory
          ? join(host.piHost.resourcesDirectory, "node/bin/node")
          : host.piHost.execPath,
        cwd: workspace.root,
        original: active?.draft,
        model: host.endpoint ? fallbackModel : undefined,
        run: active?.pipe.view(),
        revision: hash(saved()),
      };
      if (!active?.pipe.running) view.marker = markerId(receipt);
      const approve = async (detail: string, secret = false) => {
        if (detail.length > 24000) throw new Error("Shorten the command or use a reviewed input file.");
        const until = Date.now() + 120000;
        const message = secret
          ? tr("在独立 Pi 终端显示机密凭据？", "Reveal credentials in a separate Pi terminal?")
          : tr("允许这一次 Pi 兼容操作？", "Allow this Pi compatibility operation once?");
        const allowed = await host.ask(
          message,
          [
            tr(
              "本机账户，可执行 Shell、扩展、安装脚本并联网。Pi 可能读取项目指令，独立原生配置可能写入明文凭据。",
              "Local account access to Shell, extensions, install scripts and network. Pi can read project instructions and store credentials in its separate native profile.",
            ),
            view.owner,
            workspace.root,
            detail,
          ].join("\n"),
          host.signal,
        );
        assertCurrent();
        if (Date.now() >= until) {
          host.audit(workspaceId, "expired");
          throw new Error("Review expired.");
        }
        host.audit(workspaceId, allowed ? "allowed" : "denied");
        if (!allowed) throw new Error(tr("未获授权。", "Permission denied."));
      };
      if (op.kind === "status" || op.kind === "stop" || op.kind === "finish") return view;
      if (op.kind === "acknowledge") {
        if (view.marker !== op.id) throw new Error("Recovery state changed.");
        unlinkSync(receipt);
        return { ...view, marker: undefined };
      }
      if (op.kind === "select") {
        const picker = await dialog.showOpenDialog(host.window, {
          properties: [op.directory ? "openDirectory" : "openFile"],
        });
        assertCurrent();
        return { ...view, selection: picker.filePaths[0] };
      }
      if (op.kind === "rpc" || op.kind === "reply") {
        if (!active?.pipe.running || active.pipe.id !== op.id) throw new Error("RPC is no longer connected.");
        if (op.kind === "reply") active.pipe.reply(op.promptId, op.value);
        else {
          const cmd = op.command;
          const target =
            cmd.type === "switch_session"
              ? cmd.sessionPath
              : cmd.type === "new_session"
                ? cmd.parentSession
                : cmd.type === "export_html"
                  ? cmd.outputPath
                  : undefined;
          if (target) validateDestination(host.dataDir, profile, resolve(active.cwd, target));
          if (cmd.type === "bash" || cmd.type === "export_html" || cmd.type === "switch_session" || target) {
            const paths = [active.cwd, ...(target ? [resolve(active.cwd, target)] : [])];
            const stamp = targetRevision(paths);
            const serialized = JSON.stringify(cmd);
            if (suspicious(serialized)) throw new Error("Use a credential reference.");
            await approve("Pi RPC · " + active.cwd + "\n" + serialized);
            if (targetRevision(paths) !== stamp) throw new Error("RPC target changed.");
          }
          active.pipe.command(cmd);
        }
        return { ...view, run: active.pipe.view() };
      }
      if (session?.pipe.running || installing) throw new Error("Stop the active Pi process first.");
      if (op.kind === "save" || op.kind === "load") {
        if (!(await storage.available()))
          throw new Error("System secure storage unavailable. Run settings remain unsaved.");
        if (op.kind === "save") {
          const config = JSON.stringify({ workspaceId, draft: op.draft });
          const sealed = await storage.seal(config);
          assertCurrent();
          if (hash(saved()) !== op.revision || !writePrivateFile(path, sealed, op.revision ? "replace" : "create"))
            throw new Error("Saved settings changed. Reload before saving.");
          return {
            ...view,
            revision: hash(sealed),
            notice: tr("配置已加密保存。", "Saved encrypted run configuration."),
          };
        }
        const bytes = saved();
        if (!bytes) throw new Error("No saved configuration.");
        const result = JSON.parse((await storage.unseal(bytes)).result);
        assertCurrent();
        if (result.workspaceId !== workspaceId) throw new Error("Saved settings belong to another workspace.");
        return { ...view, saved: runDraft.parse(result.draft), revision: hash(bytes) };
      }
      if (op.kind === "copy") {
        const d = op.draft;
        if (suspicious(d.stdin)) throw new Error("Remove sensitive stdin before copying.");
        const sample = example(
          d,
          d.agentDir ||
            (d.env.includes("PI_CODING_AGENT_DIR") ? process.env.PI_CODING_AGENT_DIR : undefined) ||
            profile,
          resolve(workspace.root, d.cwd),
          d.agentDir ? undefined : view.model,
        );
        await approve(
          tr("复制到系统剪贴板，包括所列输入", "Copy this sample including its input to the clipboard") + "\n" + sample,
        );
        await clipboard.writeText(sample);
        return { ...view, notice: tr("已复制调用样例。", "Copied invocation.") };
      }
      if (view.marker) throw new Error("Review the interrupted operation before starting another.");
      const id = randomUUID();
      const begin = () => {
        if (!writePrivateFile(receipt, Buffer.from(id), "create")) throw new Error("Review the previous operation.");
      };
      const complete = (success: boolean) => {
        if (markerId(receipt) === id) unlinkSync(receipt);
        host.audit(workspaceId, success ? "applied" : "failed");
      };
      let notice: string | undefined;
      if (op.kind === "userCli") {
        const choice = await dialog.showOpenDialog(host.window, {
          properties: ["openDirectory", "createDirectory"],
          title: tr("选择独立 hadis-pi 的上级目录", "Choose the parent directory for hadis-pi"),
        });
        if (choice.canceled || !choice.filePaths[0]) return view;
        const parent = realpathSync(choice.filePaths[0]);
        const protectedRoots = [
          dirname(host.dataDir),
          ...(host.piHost.resourcesDirectory ? [host.piHost.resourcesDirectory] : []),
        ];
        const inspect = () => cliTarget(parent, op.operation, protectedRoots);
        const target = inspect();
        const parentId = lstatSync(parent).ino;
        await approve(
          [
            op.operation,
            target.file,
            op.latest
              ? "npm · https://registry.npmjs.org/ · @earendil-works/pi-coding-agent@latest"
              : "Pi 1.8.0 · offline",
            op.all ? "pi update --extensions · " + profile : "",
          ].join("\n"),
        );
        if (inspect().stamp !== target.stamp) throw new Error("CLI target changed.");
        const controller = new AbortController();
        installing = controller;
        begin();
        try {
          const result = await installCli(
            host.piHost,
            target,
            op.latest,
            op.operation === "reinstall",
            controller.signal,
            () => {
              assertCurrent();
              if (realpathSync(parent) !== parent || lstatSync(parent).ino !== parentId)
                throw new Error("CLI parent changed.");
            },
          );
          notice = result.path + " · Pi " + result.version;
          complete(true);
        } catch (error) {
          complete(false);
          throw error;
        } finally {
          installing = undefined;
        }
        if (!op.all) return { ...view, notice };
      }
      const draft = op.kind === "start" ? op.draft : runDraft.parse({ command: "update --extensions" });
      const key = op.kind === "start" ? op.key : undefined;
      const plan = launchPlan(
        host.piHost,
        { dataDir: host.dataDir, workspace: workspace.root, profile, endpoint: host.endpoint },
        draft,
        key,
      );
      const detail = [
        plan.cwd,
        "PI_CODING_AGENT_DIR=" + plan.agent,
        "sessions · " + plan.sessionDir,
        "env · " + draft.env.join(", "),
        JSON.stringify(draft.overrides),
        "PI_OFFLINE · " + draft.offline,
        draft.terminalCommand,
        ["/share", "/bug"].includes(draft.terminalCommand)
          ? tr(
              "Pi 原生分享可能包含会话分支、系统提示和工具定义，原生报告发给 Pi 开发者。",
              "Native Pi sharing can disclose branches, system prompts and tools. Native reports go to Pi developers.",
            )
          : "",
        "pi " + JSON.stringify(plan.args),
        key ? tr("包含一次性模型密钥", "One-time model credential") : "",
        "stdin · " + (draft.stdinFile || Buffer.byteLength(draft.stdin) + " B · " + hash(Buffer.from(draft.stdin))),
        tr("原生项目发现及显式资源遵循 Pi 参数。", "Pi resolves project resources and explicit paths natively."),
        plan.revision,
      ].join("\n");
      await approve(detail, plan.secret);
      if (plan.secret)
        await approve(
          tr("仅在终端显示，勿复制到日志。", "Terminal only. Keep this out of logs.") +
            "\n" +
            JSON.stringify(plan.args),
          true,
        );
      const prepared = plan.prepare();
      assertCurrent();
      begin();
      try {
        if (plan.terminal) {
          const ttyRevision = targetRevision([
            plan.cwd,
            plan.agent,
            ...draft.extensions.map((v) => resolve(plan.cwd, v)),
          ]);
          await host.terminals.open({
            workspaceId,
            directory: plan.cwd,
            command: "Pi · " + draft.command,
            assertCurrent,
            draft: draft.terminalCommand || undefined,
            nativeDraft: draft.terminalCommand || undefined,
            launch: (publish) =>
              startPty(
                {
                  workspace: plan.cwd,
                  publish(event) {
                    if (event.type === "exit") complete(event.code === 0 && !event.signal);
                    publish(event);
                  },
                  assertCurrent() {
                    assertCurrent();
                    if (
                      targetRevision([plan.cwd, plan.agent, ...draft.extensions.map((v) => resolve(plan.cwd, v))]) !==
                      ttyRevision
                    )
                      throw new Error("Terminal target changed.");
                  },
                },
                { file: prepared.node, args: [prepared.cli, ...prepared.args], env: prepared.env, interrupt: "\x03" },
              ),
          });
          return { ...view, terminal: true };
        }
        const pipe = nativePipe(prepared, id);
        session = { workspaceId, cwd: plan.cwd, pipe, draft };
        void pipe.done
          .then(() => complete(pipe.view().status === "completed"))
          .catch(() => host.audit(workspaceId, "failed"));
        return { ...view, run: pipe.view(), notice };
      } catch (error) {
        complete(false);
        throw error;
      }
    },
  };
}
