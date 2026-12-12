import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Button, IconButton, Spinner } from "./controls.js";
import { Icon, type Glyph } from "./icons.js";
import { useLabels } from "./theme.js";

type Contents = { children: ReactNode };
export function Card({ children }: Contents) {
  return <div className="hd-card">{children}</div>;
}
export function Panel({ title, children }: Contents & { title: string }) {
  return (
    <section className="hd-panel">
      <h3>{title}</h3>
      <Card>{children}</Card>
    </section>
  );
}
export function Setting({
  title,
  description,
  source,
  children,
}: Contents & { title: string; description?: string; source?: string }) {
  return (
    <div className="hd-setting">
      <div>
        <strong>{title}</strong>
        {description ? <p>{description}</p> : null}
        {source ? <small>{source}</small> : null}
      </div>
      <div className="hd-value">{children}</div>
    </div>
  );
}
export function List({ label, children }: Contents & { label: string }) {
  return (
    <ul className="hd-list" aria-label={label}>
      {children}
    </ul>
  );
}
type Entry = {
  label: string;
  current?: boolean;
  onSelect: () => void;
  trailing?: ReactNode;
  disabledReason?: string;
};
export function NavItem({
  label,
  current,
  onSelect,
  trailing,
  disabledReason,
  icon,
}: Entry & { icon: Glyph }) {
  return (
    <li>
      <Button
        kind="text"
        icon={icon}
        aria-current={current ? "page" : undefined}
        onClick={onSelect}
        disabledReason={disabledReason}
      >
        <span>{label}</span>
        {trailing}
      </Button>
    </li>
  );
}
export function SessionItem({ label, current, onSelect, trailing, disabledReason }: Entry) {
  return (
    <li>
      <Button
        kind="text"
        aria-current={current ? "true" : undefined}
        onClick={onSelect}
        disabledReason={disabledReason}
      >
        <span className="hd-truncate" title={label}>
          {label}
        </span>
        {current ? <span className="hd-dot" /> : null}
      </Button>
      {trailing}
    </li>
  );
}
type Tone = "neutral" | "success" | "warning" | "error" | "info";
export function Badge({ tone = "neutral", children }: Contents & { tone?: Tone }) {
  return (
    <span className="hd-badge" data-tone={tone}>
      {children}
    </span>
  );
}
const symbols = {
  neutral: "clock",
  success: "check",
  warning: "warn",
  error: "warn",
  info: "shield",
} as const;
export function Status({ tone = "neutral", children }: Contents & { tone?: Tone }) {
  return (
    <span role="status" data-tone={tone} className="hd-status">
      <Icon name={symbols[tone]} size={15} />
      {children}
    </span>
  );
}
type NoticeProps = Contents & { tone?: Tone; onClose?: () => void; action?: ReactNode };
export function Notice({ tone = "info", children, onClose, action }: NoticeProps) {
  const t = useLabels();
  return (
    <div className="hd-notice" data-tone={tone}>
      <div role={tone === "error" ? "alert" : "status"}>
        <Icon name={symbols[tone]} />
        {children}
      </div>
      {action}
      {onClose ? <IconButton label={t.close} icon="close" onClick={onClose} /> : null}
    </div>
  );
}
export function ErrorNotice(props: Omit<NoticeProps, "tone">) {
  return <Notice {...props} tone="error" />;
}
export function Toast(props: NoticeProps & { onClose: () => void }) {
  return (
    <div className="hd-toast">
      <Notice {...props} />
    </div>
  );
}
export function Progress({ label, value }: { label: string; value?: number }) {
  const percent = value === undefined ? undefined : Math.max(0, Math.min(100, value));
  return (
    <div className="hd-progress">
      <span>{label}</span>
      {percent === undefined ? <Spinner /> : <small>{percent}%</small>}
      <progress aria-label={label} max="100" value={percent} />
    </div>
  );
}
export function Skeleton({ label }: { label?: string }) {
  const t = useLabels();
  return (
    <div className="hd-skeleton" role="status" aria-label={label || t.loading}>
      <span />
      <span />
      <span />
    </div>
  );
}
export function EmptyState({
  icon,
  title,
  detail,
  action,
}: {
  icon: Glyph;
  title: string;
  detail: string;
  action: ReactNode;
}) {
  return (
    <div className="hd-empty">
      <Icon name={icon} size={29} />
      <h3>{title}</h3>
      <p>{detail}</p>
      {action}
    </div>
  );
}
export function ToolCall({
  summary,
  target,
  children,
  state,
}: Contents & { summary: string; target: string; state: "running" | "done" | "error" | "cancelled" }) {
  return (
    <details className="hd-call">
      <summary>
        {state === "running" ? (
          <Spinner />
        ) : (
          <Icon name={state === "done" ? "check" : state === "error" ? "warn" : "stop"} size={16} />
        )}
        {summary}
        <code>{target}</code>
        <Icon name="next" size={13} />
      </summary>
      <div>{children}</div>
    </details>
  );
}

export type ChangeLine = {
  id: string;
  kind: "added" | "removed" | "unchanged";
  number?: number;
  text: string;
};
type Decision = "approve" | "reject";
export type ReviewProps = {
  requestId: string;
  file: string;
  target: string;
  mode: string;
  impact: string;
  lines: readonly ChangeLine[];
} & (
  | { state: "pending"; onDecide: (requestId: string, choice: Decision) => void }
  | { state: "busy" | "approved" | "expired" | "rejected" | "error"; onDecide?: never }
);

// Presentation only. The host supplies an immutable review revision and owns all decisions.
// A fresh decision after failure/expiry requires a new request, never a client-side retry.
export function FileReview(props: ReviewProps) {
  return <Review key={props.requestId} {...props} />;
}
function Review(props: ReviewProps) {
  const { requestId, file, target, mode, impact, lines, state } = props;
  const t = useLabels(),
    locked = useRef(false),
    [sent, setSent] = useState(false);
  const [retired, retire] = useState(state !== "pending");
  useLayoutEffect(() => {
    if (state !== "pending") retire(true);
  }, [state]);
  const phase = state !== "pending" ? state : retired ? "expired" : sent ? "busy" : "pending";
  function decide(choice: Decision) {
    if (
      locked.current ||
      phase !== "pending" ||
      props.state !== "pending" ||
      (choice === "approve" && !available)
    )
      return;
    locked.current = true;
    setSent(true);
    props.onDecide(requestId, choice);
  }
  const added = lines.filter((l) => l.kind === "added").length;
  const removed = lines.filter((l) => l.kind === "removed").length;
  const available =
    requestId.trim() && file.trim() && target.trim() && mode.trim() && impact.trim() && added + removed;
  return (
    <section className="hd-review" aria-label={file}>
      <header>
        <Icon name="code" />
        <strong>{file}</strong>
        <span className="hd-counts">
          <span className="hd-plus">+{added}</span>
          <span className="hd-minus">−{removed}</span>
        </span>
        <span role="status">
          <Badge
            tone={
              phase === "pending"
                ? "warning"
                : phase === "approved"
                  ? "success"
                  : phase === "error" || phase === "expired"
                    ? "error"
                    : "neutral"
            }
          >
            {t[phase]}
          </Badge>
        </span>
      </header>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: focus is required for keyboard scrolling of long lines. */}
      <section className="hd-diff" aria-label={t.diff} tabIndex={0}>
        <div>
          {lines.map((line) => (
            <div key={line.id} data-kind={line.kind}>
              <span>{line.number}</span>
              <span>
                <span className="hd-sr">{t[line.kind]}</span>
                {line.kind === "added" ? "+" : line.kind === "removed" ? "−" : " "}
              </span>
              <code>{line.text}</code>
            </div>
          ))}
        </div>
      </section>
      <footer>
        <Icon name="shield" size={16} />
        <div className="hd-impact">
          <strong>{mode}</strong> · {impact}
          <small>{target}</small>
        </div>
        {phase === "pending" ? (
          <div className="hd-actions">
            <Button onClick={() => decide("reject")}>{t.reject}</Button>
            <Button
              kind="primary"
              icon="check"
              disabledReason={!available ? t.disabled : undefined}
              onClick={() => decide("approve")}
            >
              {t.approve}
            </Button>
          </div>
        ) : null}
      </footer>
    </section>
  );
}
