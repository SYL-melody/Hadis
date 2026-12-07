/// <reference types="vite/client" />
import { editor } from "monaco-editor/editor/editor.api.js";
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker&inline";
import JsonWorker from "monaco-editor/language/json/json.worker.js?worker&inline";
import "monaco-editor/language/json/monaco.contribution.js";
import "monaco-editor/languages/definitions/javascript/register.js";
import "monaco-editor/languages/definitions/markdown/register.js";
import "monaco-editor/languages/definitions/python/register.js";
import "monaco-editor/languages/definitions/typescript/register.js";
import "monaco-editor/languages/definitions/yaml/register.js";
import { useEffect, useRef } from "react";

globalThis.MonacoEnvironment = {
  getWorker: (_id, label) => label === "json" ? new JsonWorker() : new EditorWorker(),
};

function syntax(path: string) {
  const extension = path.split(".").at(-1)?.toLowerCase();
  const languages: Record<string, string> = { json: "json", jsonc: "json", md: "markdown", yaml: "yaml", yml: "yaml", js: "javascript",
    jsx: "javascript", ts: "typescript", tsx: "typescript", py: "python" };
  return extension && Object.hasOwn(languages, extension) ? languages[extension] : "plaintext";
}

export default function CodeEditor({ path, value, before, label, onChange }: {
  path: string; value: string; before?: string; label: string; onChange?(value: string): void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const model = useRef<editor.ITextModel>(null);
  const valueRef = useRef(value);
  const update = useRef(onChange);
  valueRef.current = value;
  update.current = onChange;
  const editable = Boolean(onChange);

  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const appearance = document.documentElement;
    const fontSize = () => Math.round(13 * (Number(appearance.style.getPropertyValue("--ui-font-scale")) || 1));
    const theme = () => appearance.dataset.theme === "dark" ? "vs-dark" : "vs";
    const current = editor.createModel(valueRef.current, syntax(path));
    model.current = current;
    const options = { automaticLayout: true, ariaLabel: label, minimap: { enabled: false },
      readOnly: !editable, fontSize: fontSize(), theme: theme(), links: false, scrollBeyondLastLine: false,
      wordWrap: "on" as const, contextmenu: false, autoSurround: "never" as const };
    const native = before === undefined ? editor.create(host, { ...options, model: current })
      : editor.createDiffEditor(host, { ...options, originalEditable: false, renderSideBySide: true, diffAlgorithm: "advanced" });
    const original = before === undefined ? undefined : editor.createModel(before, syntax(path));
    if (original && "getModifiedEditor" in native) native.setModel({ original, modified: current });
    const preferences = new MutationObserver(() => {
      editor.setTheme(theme());
      native.updateOptions({ fontSize: fontSize() });
    });
    preferences.observe(appearance, { attributes: true, attributeFilter: ["data-theme", "style"] });
    const subscription = editable ? current.onDidChangeContent(() => update.current?.(current.getValue(undefined, true))) : undefined;
    return () => {
      subscription?.dispose();
      preferences.disconnect();
      native.dispose();
      original?.dispose();
      current.dispose();
      model.current = null;
    };
  }, [path, before, label, editable]);

  useEffect(() => {
    if (model.current && model.current.getValue(undefined, true) !== value) model.current.setValue(value);
  }, [value]);

  return <div ref={container} className="code-editor" data-testid={before === undefined ? "code-editor" : "code-diff"} />;
}
