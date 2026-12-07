import { useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { LocalModelProfile, SessionModel } from "../../../../packages/contracts/local-model.js";

type Invoke = (action: DesktopAction) => Promise<boolean>;
type SessionScope = { workspaceId: string; sessionId: string; generation: number };

export function ModelSettings({ profiles, patterns, idle, zh, invoke }: {
  profiles: LocalModelProfile[];
  patterns: string[];
  idle: boolean;
  zh: boolean;
  invoke: Invoke;
}) {
  const [profileId, setProfileId] = useState("");
  const selected = profiles.find((profile) => profile.provider === profileId && profile.verifiedAt !== null);
  return (
    <details className="model-settings" data-testid="model-settings">
      <summary>{zh ? "模型连接" : "Model connections"}</summary>
      <label htmlFor="model-profile">{zh ? "本地配置" : "Local profile"}</label>
      <select id="model-profile" data-testid="model-profile" value={selected?.provider ?? ""} disabled={!idle}
        onChange={({ target }) => setProfileId(target.value)}>
        <option value="">{zh ? "添加本地模型…" : "Add a local model…"}</option>
        {profiles.filter(({ verifiedAt }) => verifiedAt !== null).map((profile) => (
          <option key={profile.provider} value={profile.provider}>{profile.name}</option>
        ))}
      </select>
      {selected?.verifiedAt && <p className="verified" data-testid="model-verified">{zh ? "上次验证通过" : "Last verified"} {new Date(selected.verifiedAt).toLocaleString()}</p>}
      <form key={selected ? `${selected.provider}-${selected.verifiedAt}` : "draft"} onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        const name = String(values.get("model-name") ?? "");
        void invoke({ action: "connectModel", provider: selected?.provider, profile: {
          name, endpoint: String(values.get("endpoint") ?? ""), modelId: String(values.get("model-id") ?? ""),
          images: values.has("images"), reasoning: values.has("reasoning"),
        } });
      }}>
        <label>{zh ? "名称" : "Name"}<input name="model-name" data-testid="profile-name" required maxLength={160} defaultValue={selected?.name} /></label>
        <label>{zh ? "本地 API 地址" : "Local API URL"}<input type="url" name="endpoint" data-testid="profile-endpoint" required maxLength={200}
          placeholder="http://127.0.0.1:8000/v1" defaultValue={selected?.endpoint} /></label>
        <label>{zh ? "模型 ID" : "Model ID"}<input name="model-id" data-testid="profile-model" required maxLength={160} defaultValue={selected?.modelId} /></label>
        <label className="model-check"><input name="images" type="checkbox" defaultChecked={selected?.images} />{zh ? "接受图片" : "Accepts images"}</label>
        <label className="model-check"><input name="reasoning" type="checkbox" defaultChecked={selected?.reasoning} />{zh ? "支持思考级别" : "Supports thinking levels"}</label>
        <button type="submit" data-testid="connect-model" disabled={!idle}>{zh ? "测试并保存" : "Test and save"}</button>
        {selected && <button type="button" disabled={!idle} data-testid="remove-model" onClick={() => {
          void invoke({ action: "removeModel", provider: selected.provider });
        }}>{zh ? "移除配置" : "Remove profile"}</button>}
      </form>
      {profiles.length > 0 && <form key={patterns.join("\n")} onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const next = String(data.get("scope") ?? "").split("\n").map((entry) => entry.trim()).filter(Boolean);
        void invoke({ action: "saveModelScope", patterns: next });
      }}>
        <label>{zh ? "循环范围，每行一项" : "Cycling scope, one pattern per line"}
          <textarea name="scope" rows={2} data-testid="model-scope" defaultValue={patterns.join("\n")} />
        </label>
        <button type="submit" data-testid="save-model-scope" disabled={!idle}>{zh ? "保存范围" : "Save scope"}</button>
      </form>}
    </details>
  );
}

export function ModelControls({ profiles, model, scope, idle, zh, invoke }: {
  profiles: LocalModelProfile[];
  model: SessionModel;
  scope: SessionScope;
  idle: boolean;
  zh: boolean;
  invoke: Invoke;
}) {
  const choice = { provider: model.provider, modelId: model.modelId };
  const selected = profiles.find((profile) => profile.provider === model.provider);
  return (
    <div className="model-controls">
      <label>{zh ? "模型" : "Model"}
        <select data-testid="active-model" value={model.provider} disabled={!idle} onChange={({ target }) => {
          const profile = profiles.find(({ provider }) => provider === target.value);
          if (profile) void invoke({ ...scope, action: "chooseModel", model: { provider: profile.provider, modelId: profile.modelId } });
        }}>
          {profiles.map((profile) => <option key={profile.provider} value={profile.provider}>{profile.name} · {profile.modelId}</option>)}
        </select>
      </label>
      <label>{zh ? "思考" : "Thinking"}
        <select data-testid="thinking" value={model.thinking} disabled={!idle}
          onChange={({ target }) => {
            const thinking = model.availableThinking.find((level) => level === target.value);
            if (thinking) void invoke({ ...scope, action: "setThinking", thinking });
          }}>
          {model.availableThinking.map((level) => <option key={level} value={level}>{level}</option>)}
        </select>
      </label>
      <details>
        <summary>{zh ? "模型操作" : "Model actions"}</summary>
        <p>{selected?.endpoint} · {selected?.images ? (zh ? "文本和图片" : "Text and images") : (zh ? "文本" : "Text")}</p>
        <p><code>{choice.provider}/{choice.modelId}</code></p>
        <button type="button" data-testid="cycle-model" disabled={!idle} onClick={() => void invoke({ ...scope, action: "cycleModel" })}>
          {zh ? "下一个模型" : "Next model"}
        </button>
        <button type="button" data-testid="save-model-default" disabled={!idle} onClick={() => void invoke({ ...scope, action: "saveModelDefault", model: choice })}>
          {zh ? "设为默认" : "Set as default"}
        </button>
        <button type="button" data-testid="save-model-thinking" disabled={!idle} onClick={() => void invoke({ ...scope, action: "saveModelThinking", model: choice, thinking: model.thinking })}>
          {zh ? "保存思考级别" : "Save thinking level"}
        </button>
      </details>
    </div>
  );
}
