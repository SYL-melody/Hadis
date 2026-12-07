import type { Attachment, FileChange, QueueState, ToolActivity } from "../../../../packages/contracts/chat.js";

type ImageType = Extract<Attachment, { kind: "image" }>["mimeType"];
const imageTypes = new Set<ImageType>(["image/png", "image/jpeg", "image/gif", "image/webp"]);

export async function stageAttachment(file: File): Promise<Attachment> {
  const name = (file.name || "Attachment").slice(0, 200);
  if (imageTypes.has(file.type as ImageType)) {
    if (file.size <= 0 || file.size > 2_000_000) throw new Error("Use an image up to 2 MB.");
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",", 2)[1]);
      reader.onerror = () => reject(new Error("Could not read the selected image."));
      reader.readAsDataURL(file);
    });
    return { kind: "image", name, mimeType: file.type as ImageType, data };
  }
  if (file.size > 32768) throw new Error("Use a text attachment up to 32 KiB.");
  const text = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  if (text.includes("\0")) throw new Error("Use a UTF-8 text file or a supported image.");
  return { kind: "text", name, text };
}

export function Queues({ queue, zh, clear, change }: { queue: QueueState; zh: boolean; clear: () => void;
  change: (kind: "steering" | "followUp", mode: QueueState["steeringMode"]) => void }) {
  const queues = [["steering", zh ? "插入当前轮" : "Steering", queue.steering, queue.steeringMode],
    ["followUp", zh ? "整轮后发送" : "Follow-up", queue.followUp, queue.followUpMode]] as const;
  return <div className="queues" data-testid="queues">
    {queues.map(([kind, label, items, mode]) => <section key={kind} data-testid={`queue-${kind}`}>
      <label>{label}<select value={mode} onChange={({ target }) => change(kind, target.value === "all" ? "all" : "one-at-a-time")}>
        <option value="one-at-a-time">{zh ? "逐条" : "One at a time"}</option><option value="all">{zh ? "全部" : "All"}</option>
      </select></label>
      {items.length > 0 && <pre>{items.join("\n\n")}</pre>}
    </section>)}
    {queue.steering.length + queue.followUp.length > 0 && <button type="button" onClick={clear} data-testid="clear-queue">
      {zh ? "移回草稿" : "Move to draft"}
    </button>}
  </div>;
}

export function ActivityPanel({ tools, changes, zh, canUndo, undo }: { tools: ToolActivity[]; changes: FileChange[];
  zh: boolean; canUndo: boolean; undo: (id: string) => void }) {
  const [diffId, setDiffId] = useState<string>();
  if (!tools.length && !changes.length) return null;
  const states = zh ? { running: "运行中", completed: "完成", failed: "失败" } : { running: "Running", completed: "Completed", failed: "Failed" };
  return <section className="activities" data-testid="tool-activity" aria-label={zh ? "工具记录" : "Tool activity"}>
    {tools.map((tool) => <details key={tool.id}>
      <summary><code>{tool.name}</code> {tool.path} <small>{states[tool.outcome]}</small></summary>
      {tool.summary && <pre>{tool.summary}</pre>}
    </details>)}
    {changes.map((change) => <details key={change.id} className="file-change">
      <summary>{change.path} · {change.undone ? (zh ? "已撤销" : "Undone") : (zh ? "已批准并应用" : "Approved and applied")}</summary>
      {change.before !== null && <pre className="before">{change.before}</pre>}
      <pre className="after">{change.after}</pre>
      <button type="button" aria-expanded={diffId === change.id} onClick={() => setDiffId(diffId === change.id ? undefined : change.id)}>
        {zh ? "查看工具变更差异" : "View tool change diff"}
      </button>
      {diffId === change.id && <FileDiff change={change} zh={zh} />}
      {!change.undone && <button type="button" data-testid="undo-change" disabled={!canUndo} onClick={() => undo(change.id)}>
        {zh ? "撤销这次更改" : "Undo this change"}
      </button>}
    </details>)}
  </section>;
}
import { useState } from "react";
import { FileDiff } from "./workspace-files.js";
