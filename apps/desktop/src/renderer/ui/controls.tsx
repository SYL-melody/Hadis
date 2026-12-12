import { useEffect, useId, useRef, type ComponentProps, type ReactNode, type KeyboardEvent } from "react";
import { Icon, type Glyph } from "./icons.js";
import { useLabels } from "./theme.js";

// Focus events from showModal, explicit focus and native focus return are synchronous.
// Only silence these transfers. Tab, focus trapping and explicit hover still provide hints.
let transferringFocus = false;
export function transferFocus(action: () => void) {
  const outer = transferringFocus;
  transferringFocus = true;
  try {
    action();
  } finally {
    transferringFocus = outer;
  }
}

// A non-interactive, top-layer hint. No window coordinates stored across opens.
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const id = useId();
  const pending = useRef<number>(0);
  const reveal = () => {
    const el = ref.current;
    if (
      !el?.isConnected ||
      !text ||
      el.matches(":popover-open") ||
      !el.parentElement?.getClientRects().length
    )
      return;
    el.showPopover();
    const anchor = el.parentElement?.getBoundingClientRect();
    if (!anchor) return;
    el.style.left = `${Math.max(
      8,
      Math.min(innerWidth - el.offsetWidth - 8, anchor.left + (anchor.width - el.offsetWidth) / 2),
    )}px`;
    el.style.top = `${
      anchor.bottom + 8 + el.offsetHeight > innerHeight
        ? Math.max(4, anchor.top - el.offsetHeight - 6)
        : anchor.bottom + 6
    }px`;
  };
  useEffect(() => () => window.clearTimeout(pending.current), []);
  const hide = () => {
    window.clearTimeout(pending.current);
    ref.current?.hidePopover();
  };
  const show = () => {
    window.clearTimeout(pending.current);
    pending.current = window.setTimeout(reveal, 250);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegate hints to focusable children without another tab stop.
    <span
      className="hd-tip"
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={() => {
        if (!transferringFocus) show();
      }}
      onBlur={hide}
      onKeyDownCapture={(e) => {
        if (e.key === "Escape") hide();
      }}
      onPointerDown={hide}
    >
      {children}
      <span ref={ref} role="tooltip" id={id} popover="manual" className="hd-hint">
        {text}
      </span>
    </span>
  );
}
type ButtonProps = Omit<ComponentProps<"button">, "disabled" | "title"> & {
  kind?: "primary" | "secondary" | "text" | "danger";
  icon?: Glyph;
  disabledReason?: string;
  busy?: boolean;
  failure?: string;
};
export function Spinner({ label }: { label?: string }) {
  const t = useLabels();
  return <span className="hd-spin" role="status" aria-label={label || t.loading} />;
}
export function Button({
  kind = "secondary",
  icon,
  disabledReason,
  busy,
  failure,
  children,
  onClick,
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  const t = useLabels();
  const reason = busy ? t.busy : disabledReason;
  const description = useId();
  const label = props["aria-label"];
  const hint = failure || reason || (!children ? label : "");
  const button = (
    <button
      {...props}
      type={type}
      aria-disabled={reason ? true : undefined}
      aria-busy={busy}
      aria-describedby={hint ? description : props["aria-describedby"]}
      className={`hd-button hd-${kind} ${!children ? "hd-icon" : ""} ${failure ? "hd-failed" : ""} ${className}`}
      onClick={(e) => {
        if (reason) {
          e.preventDefault();
          e.stopPropagation();
        } else onClick?.(e);
      }}
    >
      {busy ? (
        <Spinner label={t.busy} />
      ) : failure ? (
        <Icon name="warn" />
      ) : icon ? (
        <Icon name={icon} />
      ) : null}
      {children}
    </button>
  );
  return hint ? (
    <Tooltip text={hint}>
      {button}
      <span className="hd-sr" id={description}>
        {hint}
      </span>
    </Tooltip>
  ) : (
    button
  );
}
export function IconButton({
  label,
  kind = "text",
  ...rest
}: Omit<ButtonProps, "children" | "icon" | "aria-label"> & { icon: Glyph; label: string }) {
  return <Button {...rest} kind={kind} aria-label={label} />;
}
export function Shortcut({ children }: { children: ReactNode }) {
  return <kbd className="hd-key">{children}</kbd>;
}
type FieldProps = {
  label: string;
  hiddenLabel?: boolean;
  error?: string;
  hint?: string;
  disabledReason?: string;
  busy?: boolean;
};
function Field({
  options,
  control,
  search,
}: {
  options: FieldProps;
  control: (props: {
    id: string;
    disabled: boolean;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
    "aria-busy"?: boolean;
    className: string;
  }) => ReactNode;
  search?: boolean;
}) {
  const id = useId(),
    t = useLabels();
  const { label, hiddenLabel, disabledReason, error, hint, busy } = options;
  const help = error || disabledReason || (busy ? t.busy : hint);
  return (
    <div className="hd-field">
      <label htmlFor={id} className={hiddenLabel ? "hd-sr" : "hd-label"}>
        {label}
      </label>
      <div className="hd-input">
        {search ? <Icon name="search" size={15} /> : null}
        {control({
          id,
          className: "hd-control",
          disabled: !!disabledReason || !!busy,
          "aria-busy": busy,
          "aria-invalid": !!error,
          "aria-describedby": help ? `${id}-hint` : undefined,
        })}
      </div>
      {help ? (
        <small
          id={`${id}-hint`}
          role={error ? "alert" : undefined}
          className={error ? "hd-error" : "hd-muted"}
        >
          {help}
        </small>
      ) : null}
    </div>
  );
}
function splitField<T extends FieldProps>({
  label,
  hiddenLabel,
  error,
  hint,
  disabledReason,
  busy,
  ...input
}: T) {
  return { options: { label, hiddenLabel, error, hint, disabledReason, busy }, input };
}
type FieldAttrs<T extends "input" | "textarea" | "select"> = FieldProps &
  Omit<ComponentProps<T>, "disabled" | "id" | "className">;
export function Input(props: FieldAttrs<"input">) {
  const { options, input } = splitField(props);
  return (
    <Field
      options={options}
      search={input.type === "search"}
      control={(attrs) => <input {...input} {...attrs} />}
    />
  );
}
export function Search(props: Omit<FieldAttrs<"input">, "type">) {
  return <Input {...props} type="search" />;
}
export function TextArea({ onSubmitLine, ...props }: FieldAttrs<"textarea"> & { onSubmitLine?: () => void }) {
  const { options, input } = splitField(props);
  const composing = useRef(false);
  return (
    <Field
      options={options}
      control={(attrs) => (
        <textarea
          rows={2}
          {...input}
          {...attrs}
          onCompositionStart={(e) => {
            composing.current = true;
            input.onCompositionStart?.(e);
          }}
          onCompositionEnd={(e) => {
            composing.current = false;
            input.onCompositionEnd?.(e);
          }}
          onKeyDown={(e) => {
            input.onKeyDown?.(e);
            if (
              onSubmitLine &&
              !e.defaultPrevented &&
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.ctrlKey &&
              !e.altKey &&
              !e.metaKey &&
              !composing.current &&
              !e.nativeEvent.isComposing &&
              e.nativeEvent.keyCode !== 229
            ) {
              e.preventDefault();
              if (!e.repeat) onSubmitLine();
            }
          }}
        />
      )}
    />
  );
}
export function Select(props: FieldAttrs<"select">) {
  const { options, input } = splitField(props);
  return <Field options={options} control={(attrs) => <select {...input} {...attrs} />} />;
}
type Toggle = Omit<ComponentProps<"input">, "type" | "disabled" | "className"> & FieldProps;
function Choice({
  variant,
  label,
  hiddenLabel,
  disabledReason,
  error,
  hint,
  busy,
  ...props
}: Toggle & { variant: "switch" | "radio" | "checkbox" }) {
  const t = useLabels(),
    id = useId();
  const help = error || disabledReason || (busy ? t.busy : hint);
  return (
    <label className="hd-choice">
      <input
        {...props}
        aria-invalid={!!error}
        aria-busy={busy}
        disabled={!!disabledReason || !!busy}
        aria-describedby={help ? id : undefined}
        type={variant === "radio" ? "radio" : "checkbox"}
        role={variant === "switch" ? "switch" : undefined}
      />
      <span className={hiddenLabel ? "hd-sr" : ""}>{label}</span>
      {help ? (
        <small id={id} role={error ? "alert" : undefined} className={error ? "hd-error" : "hd-muted"}>
          {help}
        </small>
      ) : null}
    </label>
  );
}
export const Checkbox = (props: Toggle) => <Choice {...props} variant="checkbox" />;
export const Switch = (props: Toggle) => <Choice {...props} variant="switch" />;
export const Radio = (props: Toggle) => <Choice {...props} variant="radio" />;

type Options = {
  label: string;
  items: readonly { value: string; label: string; icon?: Glyph }[];
  value: string;
  onChange: (value: string) => void;
};
export function Segmented({ label, items, value, onChange }: Options) {
  const id = useId();
  return (
    <div className="hd-segment" role="radiogroup" aria-label={label}>
      {items.map((o) => (
        <label key={o.value}>
          <input
            className="hd-sr"
            name={id}
            type="radio"
            value={o.value}
            checked={value === o.value}
            onChange={() => onChange(o.value)}
          />
          {o.icon ? <Icon name={o.icon} size={15} /> : null}
          {o.label}
        </label>
      ))}
    </div>
  );
}
export function Tabs({ label, items, value, onChange, children }: Options & { children: ReactNode }) {
  const id = useId(),
    bar = useRef<HTMLDivElement>(null);
  function move(e: KeyboardEvent, index: number) {
    const next = (
      { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: items.length - 1 } as Record<
        string,
        number
      >
    )[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + items.length) % items.length;
    onChange(items[i].value);
    bar.current?.querySelectorAll("button")[i]?.focus();
  }
  return (
    <div className="hd-tabs">
      <div ref={bar} role="tablist" aria-label={label}>
        {items.map((o, i) => (
          <button
            type="button"
            role="tab"
            key={o.value}
            id={id + o.value}
            aria-selected={value === o.value}
            aria-controls={`${id}-panel`}
            tabIndex={value === o.value ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => move(e, i)}
          >
            {o.label}
          </button>
        ))}
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: Tab must reach the active panel even when it contains only text. */}
      <div role="tabpanel" tabIndex={0} id={`${id}-panel`} aria-labelledby={id + value}>
        {children}
      </div>
    </div>
  );
}
