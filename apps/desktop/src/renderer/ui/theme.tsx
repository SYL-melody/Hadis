import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { UiAppearance } from "../../../../../packages/contracts/appearance.js";

export type Locale = "zh-CN" | "en";
const translations = {
  "zh-CN": {
    close: "关闭",
    cancel: "取消",
    busy: "处理中",
    error: "操作失败",
    disabled: "审批目标、影响或差异不完整",
    pending: "等待审批",
    expired: "审批已失效",
    rejected: "已拒绝",
    approved: "已授权一次",
    reject: "拒绝",
    approve: "允许一次",
    more: "更多操作",
    added: "新增",
    removed: "删除",
    unchanged: "上下文",
    diff: "文件差异",
    loading: "加载中",
  },
  en: {
    close: "Close",
    cancel: "Cancel",
    busy: "Working",
    error: "Action failed",
    disabled: "Missing target, impact or changes",
    pending: "Review required",
    expired: "Approval expired",
    rejected: "Denied",
    approved: "Authorized once",
    reject: "Decline",
    approve: "Allow once",
    more: "More actions",
    added: "Added",
    removed: "Removed",
    unchanged: "Context",
    diff: "File changes",
    loading: "Loading",
  },
};
const Language = createContext<Locale>("zh-CN");
export const useLabels = () => translations[useContext(Language)];

type Appearance = Partial<Pick<UiAppearance, "theme" | "fontScale" | "reduceMotion">>;
export function Theme({
  locale,
  theme = "system",
  fontScale = 1,
  reduceMotion = false,
  children,
}: Appearance & { locale: Locale; children: ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setDark(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [theme]);
  return (
    <Language.Provider value={locale}>
      <div
        lang={locale}
        className="hd"
        data-palette={theme === "system" ? (dark ? "dark" : "light") : theme}
        data-reduced={reduceMotion}
        style={{ "--hd-scale": Math.min(1.5, Math.max(0.85, fontScale)) } as CSSProperties}
      >
        {children}
      </div>
    </Language.Provider>
  );
}
