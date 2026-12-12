import { useState } from "react";
import type { DesktopAction } from "../../../../packages/contracts/desktop.js";
import type { LocalModelProfile, SessionModel } from "../../../../packages/contracts/local-model.js";

import { Button, Checkbox, Input, Select, TextArea } from "./ui/index.js";

type Invoke = (action: DesktopAction) => Promise<boolean>;
type SessionScope = { workspaceId: string; sessionId: string; generation: number };

export function ModelSettings({
  profiles,
  patterns,
  idle,
  zh,
  invoke,
  active,
}: {
  profiles: LocalModelProfile[];
  patterns: string[];
  idle: boolean;
  zh: boolean;
  invoke: Invoke;
  active: SessionModel | null;
}) {
  const [profileId, setProfileId] = useState("");
  const selected = profiles.find((profile) => profile.provider === profileId && profile.verifiedAt !== null);
  const lock = idle ? undefined : zh ? "请等待当前操作结束" : "Wait for the current operation";
  const [saved, setSaved] = useState(false);
  return (
    <section className="wb-stack" data-testid="model-settings">
      <p className="hd-muted" data-testid="model-current">
        {active
          ? (zh ? "当前会话使用 " : "In this session · ") + active.modelId
          : zh
            ? "当前会话未选择模型。已保存的配置可用于新会话。"
            : "No model selected in this session. Saved profiles are available for new sessions."}
      </p>
      <Select
        label={zh ? "本地配置" : "Local profile"}
        data-testid="model-profile"
        value={selected?.provider ?? ""}
        disabledReason={lock}
        onChange={({ target }) => {
          setSaved(false);
          setProfileId(target.value);
        }}
      >
        <option value="">{zh ? "添加本地模型…" : "Add a local model…"}</option>
        {profiles
          .filter(({ verifiedAt }) => verifiedAt !== null)
          .map((profile) => (
            <option key={profile.provider} value={profile.provider}>
              {profile.name}
            </option>
          ))}
      </Select>
      {selected?.verifiedAt && (
        <small className="hd-muted" data-testid="model-verified">
          {zh ? "上次验证通过" : "Last verified"} {new Date(selected.verifiedAt).toLocaleString()}
        </small>
      )}
      <form
        className="wb-stack"
        key={selected ? selected.provider + "-" + selected.verifiedAt : "draft"}
        onChange={() => setSaved(false)}
        onSubmit={async (event) => {
          event.preventDefault();
          if (!idle) return;
          setSaved(false);
          const values = new FormData(event.currentTarget);
          const name = String(values.get("model-name") ?? "");
          const ok = await invoke({
            action: "connectModel",
            provider: selected?.provider,
            profile: {
              name,
              endpoint: String(values.get("endpoint") ?? ""),
              modelId: String(values.get("model-id") ?? ""),
              images: values.has("images"),
              reasoning: values.has("reasoning"),
            },
          });
          setSaved(ok);
        }}
      >
        <Input
          label={zh ? "名称" : "Name"}
          name="model-name"
          data-testid="profile-name"
          required
          maxLength={160}
          readOnly={!idle}
          defaultValue={selected?.name}
        />
        <Input
          label={zh ? "本地 API 地址" : "Local API URL"}
          type="url"
          name="endpoint"
          data-testid="profile-endpoint"
          required
          maxLength={200}
          placeholder="http://127.0.0.1:8000/v1"
          readOnly={!idle}
          defaultValue={selected?.endpoint}
        />
        <Input
          label={zh ? "模型 ID" : "Model ID"}
          name="model-id"
          data-testid="profile-model"
          required
          maxLength={160}
          readOnly={!idle}
          defaultValue={selected?.modelId}
        />
        <div className="wb-row">
          <Checkbox
            label={zh ? "接受图片" : "Accepts images"}
            name="images"
            disabledReason={lock}
            defaultChecked={selected?.images}
          />
          <Checkbox
            label={zh ? "支持思考级别" : "Supports thinking levels"}
            name="reasoning"
            disabledReason={lock}
            defaultChecked={selected?.reasoning}
          />
        </div>
        <small className="hd-muted">
          {zh
            ? "确认后发送合成测试消息，服务可能计费。"
            : "After confirmation a synthetic test message will be sent. Charges may apply."}
        </small>
        <div className="wb-row">
          <Button kind="primary" type="submit" data-testid="connect-model" busy={!idle}>
            {zh ? "测试并保存" : "Test and save"}
          </Button>
          {selected && (
            <Button
              kind="text"
              data-testid="remove-model"
              disabledReason={lock}
              onClick={() => {
                setSaved(false);
                void invoke({ action: "removeModel", provider: selected.provider });
              }}
            >
              {zh ? "移除配置" : "Remove profile"}
            </Button>
          )}
          {saved && <small role="status">{zh ? "测试通过，已保存" : "Test passed and saved"}</small>}
        </div>
      </form>
      {profiles.length > 0 && (
        <form
          className="wb-stack"
          key={patterns.join("\n")}
          onSubmit={(event) => {
            event.preventDefault();
            if (!idle) return;
            const data = new FormData(event.currentTarget);
            const next = String(data.get("scope") ?? "")
              .split("\n")
              .map((entry) => entry.trim())
              .filter(Boolean);
            void invoke({ action: "saveModelScope", patterns: next });
          }}
        >
          <TextArea
            label={zh ? "循环范围，每行一项" : "Cycling scope, one pattern per line"}
            name="scope"
            rows={2}
            data-testid="model-scope"
            defaultValue={patterns.join("\n")}
          />
          <Button type="submit" data-testid="save-model-scope" disabledReason={lock}>
            {zh ? "保存范围" : "Save scope"}
          </Button>
        </form>
      )}
    </section>
  );
}

export function ModelControls({
  profiles,
  model,
  scope,
  idle,
  zh,
  invoke,
}: {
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
      <label>
        {zh ? "模型" : "Model"}
        <select
          data-testid="active-model"
          value={model.provider}
          disabled={!idle}
          onChange={({ target }) => {
            const profile = profiles.find(({ provider }) => provider === target.value);
            if (profile)
              void invoke({
                ...scope,
                action: "chooseModel",
                model: { provider: profile.provider, modelId: profile.modelId },
              });
          }}
        >
          {profiles.map((profile) => (
            <option key={profile.provider} value={profile.provider}>
              {profile.name} · {profile.modelId}
            </option>
          ))}
        </select>
      </label>
      <label>
        {zh ? "思考" : "Thinking"}
        <select
          data-testid="thinking"
          value={model.thinking}
          disabled={!idle}
          onChange={({ target }) => {
            const thinking = model.availableThinking.find((level) => level === target.value);
            if (thinking) void invoke({ ...scope, action: "setThinking", thinking });
          }}
        >
          {model.availableThinking.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </label>
      <details>
        <summary>{zh ? "模型操作" : "Model actions"}</summary>
        <p>
          {selected?.endpoint} ·{" "}
          {selected?.images ? (zh ? "文本和图片" : "Text and images") : zh ? "文本" : "Text"}
        </p>
        <p>
          <code>
            {choice.provider}/{choice.modelId}
          </code>
        </p>
        <button
          type="button"
          data-testid="cycle-model"
          disabled={!idle}
          onClick={() => void invoke({ ...scope, action: "cycleModel" })}
        >
          {zh ? "下一个模型" : "Next model"}
        </button>
        <button
          type="button"
          data-testid="save-model-default"
          disabled={!idle}
          onClick={() => void invoke({ ...scope, action: "saveModelDefault", model: choice })}
        >
          {zh ? "设为默认" : "Set as default"}
        </button>
        <button
          type="button"
          data-testid="save-model-thinking"
          disabled={!idle}
          onClick={() =>
            void invoke({ ...scope, action: "saveModelThinking", model: choice, thinking: model.thinking })
          }
        >
          {zh ? "保存思考级别" : "Save thinking level"}
        </button>
      </details>
    </div>
  );
}
