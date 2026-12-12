import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent,
  type FocusEvent,
  type ToggleEvent,
  type MouseEvent,
} from "react";
import { Button, IconButton, Shortcut, transferFocus } from "./controls.js";
import { Icon, type Glyph } from "./icons.js";
import { useLabels } from "./theme.js";

type ModalProps = {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
};
function Modal({
  title,
  open,
  onClose,
  children,
  footer,
  drawer = false,
}: ModalProps & { drawer?: boolean }) {
  const id = useId(),
    ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !open) return;
    const previous = document.activeElement;
    transferFocus(() => {
      node.showModal();
      node.querySelector("button")?.focus({ preventScroll: true });
    });
    return () => {
      transferFocus(() => {
        node.close();
        if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
      });
    };
  }, [open]);
  const t = useLabels();
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={drawer ? "hd-modal hd-drawer" : "hd-modal"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const controls = [
          ...e.currentTarget.querySelectorAll<HTMLElement>(
            "a[href],button,input,textarea,select,summary,[tabindex]",
          ),
        ].filter((el) => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length);
        const [first] = controls,
          last = controls.at(-1);
        if (first && last && document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }}
    >
      <header>
        <h2 id={id}>{title}</h2>
        <IconButton label={t.close} icon="close" onClick={onClose} />
      </header>
      <div className="hd-modal-body">{children}</div>
      {footer ? <footer>{footer}</footer> : null}
    </dialog>
  );
}
export function Dialog(props: ModalProps) {
  return <Modal {...props} />;
}
export function Drawer(props: ModalProps) {
  return <Modal {...props} drawer />;
}
export function Confirm({
  accept,
  onConfirm,
  danger = false,
  busy,
  ...props
}: Omit<ModalProps, "footer"> & { accept: string; onConfirm: () => void; danger?: boolean; busy?: boolean }) {
  const t = useLabels();
  return (
    <Dialog
      {...props}
      footer={
        <>
          <Button onClick={props.onClose}>{t.cancel}</Button>
          <Button kind={danger ? "danger" : "primary"} onClick={onConfirm} busy={busy}>
            {accept}
          </Button>
        </>
      }
    />
  );
}

type Trigger = { label: string; icon?: Glyph; iconOnly?: boolean };
type Item = {
  label: string;
  action: () => void;
  shortcut?: string;
  icon?: Glyph;
  disabledReason?: string;
  danger?: boolean;
};
type MenuProps = Trigger & { items: Item[] };
function Floating({
  label,
  icon,
  iconOnly,
  items,
  children,
  context = false,
  dropdown = false,
}: Trigger & { children?: ReactNode; items?: Item[]; context?: boolean; dropdown?: boolean }) {
  const id = useId(),
    ref = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    transferFocus(() => {
      ref.current?.hidePopover();
      trigger.current?.focus({ preventScroll: true });
    });
  }
  const buttons = () =>
    Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
  function show(point?: { x: number; y: number }, last = false) {
    const node = ref.current,
      anchor = trigger.current;
    if (!node || !anchor) return;
    transferFocus(() => node.showPopover());
    const box = anchor.getBoundingClientRect();
    const x = point?.x ?? box.left,
      y = point?.y ?? box.bottom + 6;
    node.style.left = `${Math.max(8, Math.min(x, innerWidth - node.offsetWidth - 8))}px`;
    node.style.top = `${Math.max(
      8,
      y + node.offsetHeight + 8 <= innerHeight ? y : (point?.y ?? box.top) - node.offsetHeight - 6,
    )}px`;
    transferFocus(() => {
      if (items)
        buttons()
          .at(last ? -1 : 0)
          ?.focus();
      else (node.querySelector<HTMLElement>("button,input,textarea,select") ?? node).focus();
    });
  }
  function key(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (!items) return;
    if (e.key === "Tab") {
      close();
      return;
    }
    const all = buttons(),
      i = all.indexOf(document.activeElement as HTMLButtonElement);
    const next = (
      { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 } as Record<string, number>
    )[e.key];
    if (next !== undefined) {
      e.preventDefault();
      all.at(next % all.length)?.focus();
    }
  }
  const handleContext = (e: MouseEvent) => {
    e.preventDefault();
    transferFocus(() => trigger.current?.focus());
    show({ x: e.clientX, y: e.clientY });
  };
  const floating = {
    ref,
    id,
    popover: "auto" as const,
    className: "hd-pop",
    tabIndex: -1,
    "aria-label": label,
    onToggle: (e: ToggleEvent<HTMLDivElement>) => setOpen(e.currentTarget.matches(":popover-open")),
    onKeyDown: key,
    onBlur: (e: FocusEvent<HTMLDivElement>) => {
      if (
        e.relatedTarget instanceof Node &&
        !e.currentTarget.contains(e.relatedTarget) &&
        e.relatedTarget !== trigger.current
      )
        e.currentTarget.hidePopover();
    },
  };
  return (
    <div className="hd-trigger">
      <Button
        ref={trigger}
        icon={icon}
        kind={dropdown ? "secondary" : "text"}
        aria-label={label}
        aria-haspopup={items ? "menu" : "dialog"}
        aria-controls={id}
        aria-expanded={open}
        onClick={() => {
          if (ref.current?.matches(":popover-open")) close();
          else show();
        }}
        onContextMenu={context ? handleContext : undefined}
        onKeyDown={(e) => {
          if (
            (items && ["ArrowUp", "ArrowDown"].includes(e.key)) ||
            (context && (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey)))
          ) {
            e.preventDefault();
            show(undefined, e.key === "ArrowUp");
          }
        }}
      >
        {iconOnly ? null : (
          <>
            {label}
            {dropdown ? <Icon name="down" size={14} /> : null}
          </>
        )}
      </Button>
      {items ? (
        <div {...floating} role="menu">
          {items.map((item) => (
            <Button
              key={item.label}
              role="menuitem"
              tabIndex={-1}
              icon={item.icon}
              kind="text"
              className={item.danger ? "hd-error" : ""}
              disabledReason={item.disabledReason}
              onClick={() => {
                close();
                item.action();
              }}
            >
              {item.label}
              {item.shortcut ? <Shortcut>{item.shortcut}</Shortcut> : null}
            </Button>
          ))}
        </div>
      ) : (
        <div {...floating} role="dialog">
          {children}
        </div>
      )}
    </div>
  );
}
export const Menu = (props: MenuProps) => <Floating {...props} />;
export const Dropdown = (props: MenuProps) => <Floating {...props} dropdown />;
export const ContextMenu = (props: MenuProps) => <Floating {...props} context />;
export const Popover = (props: Trigger & { children: ReactNode }) => <Floating {...props} />;
