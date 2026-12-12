import type { RunCommand, RunDraft } from "./automation.js";

export function isAgent(command: RunCommand) {
  return ["print", "rpc", "json", "tui", "help", "list-models"].includes(command);
}

export const nativeUsage: Partial<Record<RunCommand, string>> = {
  "auth login": "provider [--api-key | --no-browser]",
  "auth logout": "provider",
  "auth check": "--provider NAME [--model ID] | --model ID [--json] [--credentials] [--no-refresh]",
  "auth print-api-key": "--provider NAME [--model ID] | --model ID",
  "auth print-bearer-token": "--provider NAME [--model ID] | --model ID [--min-expiry 30m]",
  "mcp add":
    "server [-l] --url URL | -- command [args…]  ·  --env --cwd --header --bearer-token-env-var --oauth-client-id --oauth-client-secret --oauth-callback-port --oauth-client-name --oauth-client-registration --exposure --description",
  "mcp remove": "server [-l]",
  "mcp list": "[--json]",
  "mcp login": "server [-l] [--timeout 300]",
  "mcp logout": "server [-l]",
  install: "source [-l] [--approve | --no-approve]",
  remove: "source [-l] [--approve | --no-approve]",
  uninstall: "source [-l] [--approve | --no-approve]",
  config: "[-l]",
  list: "[--approve | --no-approve]",
  "update source": "source",
  "update --extension": "source",
  "list-models": "[search]",
  export: "input.jsonl [output.html]",
};
const flag = (s: string) => s.startsWith("-");
const required = (v: string | undefined) => !v || flag(v);
export function suspicious(s: string) {
  return /(?:https?:\/\/[^/\s]+@|(?:^|[?&;\s])(?:access_token|api[_-]?key|password|token|secret)\s*[:=]|Bearer\s+(?!\$\{)|\b(?:sk-[a-z0-9_-]{10,}|gh[pousr]_[a-z0-9]{12,}))/i.test(
    s,
  );
}

function management(d: RunDraft) {
  const c = d.command;
  const a = d.args;
  const fail = () => {
    throw new Error("Invalid arguments for pi " + c + ". " + (nativeUsage[c] ?? ""));
  };
  if (c === "version") return ["--version"];
  if (c === "export") {
    if (required(a[0]) || a.length > 2 || a.some(flag)) fail();
    return ["--export", ...a];
  }
  if (c === "auth login" || c === "auth logout") {
    if (
      (a.includes("--api-key") && a.includes("--no-browser")) ||
      required(a[0]) ||
      (c === "auth logout" ? a.length !== 1 : a.slice(1).some((v) => !["--api-key", "--no-browser"].includes(v)))
    )
      fail();
  } else if (c.startsWith("auth ")) {
    const targets = new Set<string>();
    for (let i = 0; i < a.length; i++) {
      const f = a[i];
      if (f === "--provider" || f === "--model") {
        if (targets.has(f)) fail();
        targets.add(f);
        if (required(a[++i])) fail();
      } else if (c === "auth print-bearer-token" && f === "--min-expiry") {
        if (!/^\d+(ms|s|m|h)$/i.test(a[++i])) fail();
      } else if (c !== "auth check" || !["--json", "--credentials", "--no-refresh"].includes(f)) fail();
    }
    if (!targets.size) fail();
  } else if (c.startsWith("mcp ")) {
    if (c === "mcp list") {
      if (a.some((v) => v !== "--json")) fail();
    } else {
      if (required(a[0])) fail();
      for (let i = 1; i < a.length; i++) {
        const f = a[i];
        if (["--local", "-l"].includes(f)) continue;
        if (c === "mcp login" && f === "--timeout") {
          if (!/^[1-9]\d*$/.test(a[++i])) fail();
          continue;
        }
        if (c !== "mcp add") fail();
        if (f === "--") {
          if (required(a[i + 1])) fail();
          break;
        }
        if (
          ![
            "--url",
            "--env",
            "--cwd",
            "--header",
            "--bearer-token-env-var",
            "--oauth-client-id",
            "--oauth-client-secret",
            "--oauth-callback-port",
            "--oauth-client-name",
            "--oauth-client-registration",
            "--exposure",
            "--description",
          ].includes(f) ||
          required(a[++i])
        )
          fail();
        if (f === "--oauth-client-secret" && !/^\$\{[A-Z_][A-Z0-9_]*\}$/.test(a[i])) fail();
        if (["--env", "--header"].includes(f) && !/^[\w-]+=(?:Bearer )?\$\{[A-Z_][A-Z0-9_]*\}$/.test(a[i])) fail();
      }
      if (
        c === "mcp add" &&
        a.slice(0, a.includes("--") ? a.indexOf("--") : a.length).includes("--url") === a.includes("--")
      )
        fail();
    }
  } else {
    const source = ["install", "remove", "uninstall", "update source", "update --extension"].includes(c);
    if (source && required(a[0])) fail();
    if (c === "update source" && ["pi", "self"].includes(a[0])) throw new Error("Use the separate user CLI installer.");
    const allowed = ["--approve", "--no-approve", "-a", "-na"];
    if (a.some((v) => v === "--approve" || v === "-a") && a.some((v) => v === "--no-approve" || v === "-na")) fail();
    if (["install", "remove", "uninstall", "config"].includes(c)) allowed.push("-l", "--local");
    if (a.slice(Number(source)).some((v) => !allowed.includes(v))) fail();
  }
  return [...(c === "update source" ? ["update"] : c.split(" ")), ...a];
}

export function nativeArguments(d: RunDraft, fallback?: string) {
  const c = d.command;
  if (new Set(d.env).size !== d.env.length || d.env.includes("PI_OFFLINE"))
    throw new Error("Use unique environment names and the offline toggle.");
  if (d.args.includes("--agent-dir") || d.env.some((v) => Object.hasOwn(d.overrides, v)))
    throw new Error("Conflicting profile or environment settings.");
  if (suspicious(d.stdin)) throw new Error("Remove sensitive stdin before preview.");
  if (
    d.env.some((v) =>
      /^(NODE|ELECTRON|DYLD|LD_|BASH_ENV|ENV$|SHELL$|HOME$|PATH$|HADIS_|PI_SELF_UPDATE_COMMAND|PI_CODING_AGENT$|AI_AGENT$|OSC7577_TOKEN|PI_(SESSION_ID|SESSION_FILE|MODEL|PROVIDER|REASONING_LEVEL)$)/.test(
        v,
      ),
    )
  )
    throw new Error("Reserved process variable.");
  const args: string[] = [];
  if (isAgent(c)) {
    if (c === "rpc" && (d.messages.length || d.stdin || d.stdinFile))
      throw new Error("RPC uses protocol messages and images. Remove stdin and CLI messages.");
    if (d.stdin && d.stdinFile) throw new Error("Choose text or a file for stdin.");
    if (c !== "tui" && d.terminalCommand) throw new Error("Slash command drafts require a terminal.");
    if (d.provider && !d.model) throw new Error("--provider requires --model.");
    if (d.session === "resume" && c !== "tui") throw new Error("Use TUI for --resume, or choose a session file or ID.");
    if (d.tools) {
      const names = d.tools.split(",").map((s) => s.trim());
      const mods = names.filter((n) => /^[+-]/.test(n));
      if (
        names.includes("") ||
        (mods.length && (mods.length !== names.length || mods.some((n) => n.includes("*") || n.length < 2)))
      )
        throw new Error("Use tool names or exact +/- modifiers separately.");
    }
    if (d.newSessionId && !["fork", "no-session", "new"].includes(d.session))
      throw new Error("A new session ID cannot accompany an existing session.");
    const fixedId = d.session === "session-id" ? d.locator : d.newSessionId;
    if ((fixedId || d.session === "session-id") && !/^[a-zA-Z0-9](?:[a-zA-Z0-9._-]*[a-zA-Z0-9])?$/.test(fixedId))
      throw new Error("Invalid session ID.");
    if (c === "print") args.push("--print", "--mode", "text");
    if (c === "json" || c === "rpc") args.push("--mode", c);
    if (c === "tui") args.push("--tui-mode", d.tui);
    if (c === "help") args.push("--help");
    if (c === "list-models") {
      if (d.args.length > 1 || d.args.some(flag)) throw new Error("Provide at most one model search.");
      args.push("--list-models", ...d.args);
    }
    const add = (name: string, ...values: string[]) => {
      for (const v of values) if (v) args.push("--" + name, v);
    };
    if (d.session !== "new") {
      args.push("--" + d.session);
      if (["session", "session-id", "fork"].includes(d.session)) {
        if (required(d.locator)) throw new Error("Select the session file or enter its ID.");
        args.push(d.locator);
      }
    }
    add("session-id", d.newSessionId);
    add("session-dir", d.sessionDir);
    add("name", d.name);
    add("provider", d.provider);
    add("model", d.model || (!d.models && c !== "list-models" && c !== "help" ? (fallback ?? "") : ""));
    add("models", d.models);
    add("thinking", d.thinking);
    add("tools", d.tools);
    add("exclude-tools", d.excludeTools);
    if (d.disable) args.push("--" + d.disable);
    for (const block of d.blocked) args.push("--no-" + block);
    if (d.blocked.includes("extensions") && !d.blocked.includes("mcp") && !d.extensions.includes("builtin:mcp"))
      add("extension", "builtin:mcp");
    add("extension", ...d.extensions);
    add("skill", ...d.skills);
    add("prompt-template", ...d.prompts);
    add("theme", ...d.themes);
    add("use-theme", d.theme);
    add("system-prompt", d.system);
    add("append-system-prompt", ...d.append);
    if (d.trust !== "inherit") args.push("--" + d.trust);
    if (d.verbose) args.push("--verbose");
    if (d.offline) args.push("--offline");
    // Extension flags are canonical long options. Never let them override the reviewed Pi launch fields.
    for (const entry of d.argv) {
      if (
        !/^--[A-Za-z][\w-]*(?:=.*)?$/.test(entry) ||
        /^--(?:no-.*|help|version|mode|print|export|api-key|model[s]?|provider|list-models|thinking|session(?:-id|-dir)?|resume|continue|fork|name|agent-dir|tools|exclude-tools|extension|skill|prompt-template|theme|use-theme|system-prompt|append-system-prompt|approve|offline|verbose|tui-mode)(?:=|$)/.test(
          entry,
        )
      )
        throw new Error("Use --extension-flag or --extension-flag=value for additional argv.");
      args.push(entry);
    }
    if (args.includes("--agent-dir") || args.includes("--")) throw new Error("Reserved delimiter in Pi option.");
    if (d.messages.length) args.push("--", ...d.messages);
  } else args.push(...management(d));
  if (d.agentDir) args.unshift("--agent-dir", d.agentDir);
  if (
    args.some(suspicious) ||
    args.some(
      (v) =>
        /^--(?:api[-_]?key|password|token|secret|credential|authorization)(?:=|$)/i.test(v) &&
        !(c === "auth login" && v === "--api-key"),
    )
  )
    throw new Error("Use an environment reference or a one-time key, not a credential in argv.");
  const secret = c.startsWith("auth print-") || (c === "auth check" && args.includes("--credentials"));
  const terminal = secret || ["auth login", "config", "mcp login", "tui"].includes(c);
  if ((terminal || !isAgent(c)) && (d.stdin || d.stdinFile))
    throw new Error("Remove redirected stdin for this command.");
  return { args, secret, terminal };
}
export const shellQuote = (v: string) => "'" + v.replaceAll("'", "'\\''") + "'";
export function example(d: RunDraft, agent: string, cwd: string, fallback?: string) {
  const { args } = nativeArguments(d, fallback);
  const env = [
    ...Object.entries(d.overrides).map(([k, v]) => k + "=" + v),
    ...(d.offline ? ["PI_OFFLINE=1"] : []),
    ...d.env.filter((name) => name !== "PI_CODING_AGENT_DIR").map((name) => name + '="$' + name + '"'),
    d.env.includes("PI_CODING_AGENT_DIR") && !d.agentDir
      ? 'PI_CODING_AGENT_DIR="$PI_CODING_AGENT_DIR"'
      : "PI_CODING_AGENT_DIR=" + shellQuote(agent),
  ];
  const input = d.stdin ? "printf '%s' " + shellQuote(d.stdin) + " | " : "";
  return (
    "cd " +
    shellQuote(cwd) +
    " && " +
    input +
    env.join(" ") +
    " pi " +
    args.map(shellQuote).join(" ") +
    (d.stdinFile ? " < " + shellQuote(d.stdinFile) : "")
  );
}
