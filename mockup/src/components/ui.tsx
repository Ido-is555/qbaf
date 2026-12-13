import React, { useEffect } from "react";
import { AlertTriangle, CheckCircle2, CircleDashed, FlaskConical, HelpCircle, X, Info, CheckCheck, XCircle } from "lucide-react";
import type { Verification, Side } from "../data/case";
import { VER_LABEL, SIDE_LABEL } from "../data/case";
import { useApp } from "../state/AppContext";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "agent" | "subtle";
export function Button({ variant = "secondary", size = "md", icon, children, className, ...rest }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; icon?: React.ReactNode }) {
  const v: Record<BtnVariant, string> = {
    primary: "bg-brand text-white hover:bg-blue-700 border-brand shadow-sm",
    secondary: "bg-surface text-ink border-line hover:bg-surface-2",
    ghost: "bg-transparent text-muted border-transparent hover:bg-surface-2 hover:text-ink",
    danger: "bg-surface text-attack border-attack/30 hover:bg-attack/5",
    agent: "bg-agent text-white border-agent hover:bg-violet-700 shadow-sm",
    subtle: "bg-surface-2 text-ink border-transparent hover:bg-line/60",
  };
  const s = { sm: "h-7 px-2.5 text-[12.5px] gap-1.5", md: "h-9 px-3.5 text-[13.5px] gap-2", lg: "h-11 px-5 text-[15px] gap-2" }[size];
  return (
    <button {...rest} className={cx("inline-flex items-center justify-center rounded-lg border font-medium transition-colors whitespace-nowrap disabled:opacity-45 disabled:pointer-events-none cursor-pointer", v[variant], s, className)}>
      {icon}{children}
    </button>
  );
}

export function Card({ children, className, title, action, sub, pad = true, ...rest }: Omit<React.HTMLAttributes<HTMLDivElement>, "title"> & { title?: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode; pad?: boolean }) {
  return (
    <div {...rest} className={cx("card", className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2.5 border-b border-line/70">
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-ink truncate">{title}</div>
            {sub && <div className="text-[12px] text-muted mt-0.5">{sub}</div>}
          </div>
          {action}
        </div>
      )}
      <div className={pad ? "p-4" : ""}>{children}</div>
    </div>
  );
}

export function PageHeader({ title, sub, actions, badge }: { title: string; sub?: string; actions?: React.ReactNode; badge?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-[24px] font-bold tracking-tight text-ink" style={{ fontFamily: "var(--font-he)" }}>{title}</h1>
          {badge}
        </div>
        {sub && <p className="text-[14px] text-muted mt-1">{sub}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap justify-end">{actions}</div>}
    </div>
  );
}

export function Chip({ children, className, color }: { children: React.ReactNode; className?: string; color?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-md border px-1.5 h-[22px] text-[11.5px] font-medium whitespace-nowrap", className)}
      style={color ? { color, borderColor: color + "40", background: color + "12" } : undefined}>
      {children}
    </span>
  );
}

export const VER_COLOR: Record<Verification, string> = {
  verified: "#059669", partial: "#D97706", contradiction: "#DC2626", missing: "#64748B", hypothetical: "#9333EA",
};
const VER_ICON: Record<Verification, React.ElementType> = {
  verified: CheckCircle2, partial: CircleDashed, contradiction: AlertTriangle, missing: HelpCircle, hypothetical: FlaskConical,
};
export function VerBadge({ v, compact }: { v: Verification; compact?: boolean }) {
  const I = VER_ICON[v];
  return <Chip color={VER_COLOR[v]}><I size={12} strokeWidth={2.2} />{!compact && VER_LABEL[v]}</Chip>;
}
export function VerIcon({ v, size = 13 }: { v: Verification; size?: number }) {
  const I = VER_ICON[v];
  return <span title={VER_LABEL[v]}><I size={size} color={VER_COLOR[v]} strokeWidth={2.2} /></span>;
}

export const SIDE_COLOR: Record<Side, string> = { prosecution: "#DC2626", defense: "#2563EB" };
export function SideChip({ side }: { side: Side }) {
  return <Chip color={SIDE_COLOR[side]}>{SIDE_LABEL[side]}</Chip>;
}

export function StrengthBar({ value, color, className, height = 6 }: { value: number; color?: string; className?: string; height?: number }) {
  const c = color ?? (value >= 0.6 ? "#16A34A" : value >= 0.4 ? "#D97706" : "#DC2626");
  return (
    <div className={cx("w-full rounded-full bg-surface-2 overflow-hidden", className)} style={{ height }}>
      <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(2, value * 100)}%`, background: c }} />
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, size = "md" }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  return (
    <div className="inline-flex rounded-lg border border-line bg-surface-2 p-0.5">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)}
          className={cx("rounded-md px-3 font-medium transition-all cursor-pointer", size === "sm" ? "h-7 text-[12.5px]" : "h-8 text-[13px]",
            value === o.value ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: React.ReactNode }) {
  return (
    <button onClick={() => onChange(!on)} className="inline-flex items-center gap-2 cursor-pointer select-none text-[13px] text-ink">
      <span className={cx("relative w-8 h-[18px] rounded-full transition-colors", on ? "bg-brand" : "bg-line")}>
        <span className={cx("absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow transition-all", on ? "right-[16px]" : "right-[2px]")} />
      </span>
      {label}
    </button>
  );
}

export function Modal({ open, onClose, title, children, footer, width = 520 }: { open: boolean; onClose: () => void; title: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-navy/40 backdrop-blur-[2px] fade-up no-print" onMouseDown={onClose}>
      <div className="card shadow-2xl max-h-[86vh] flex flex-col" style={{ width }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-line">
          <div className="text-[15px] font-semibold">{title}</div>
          <button onClick={onClose} className="text-muted hover:text-ink cursor-pointer"><X size={18} /></button>
        </div>
        <div className="p-5 overflow-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-line flex justify-start gap-2 bg-surface-2/50 rounded-b-[10px]">{footer}</div>}
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useApp();
  const icon = { info: Info, success: CheckCheck, warn: AlertTriangle, error: XCircle };
  const color = { info: "#2563EB", success: "#059669", warn: "#D97706", error: "#DC2626" };
  return (
    <div className="fixed bottom-5 left-5 z-[80] flex flex-col gap-2 no-print">
      {toasts.map((t) => {
        const I = icon[t.kind];
        return (
          <div key={t.id} className="card fade-up flex items-center gap-2.5 px-3.5 py-2.5 shadow-lg min-w-[260px] max-w-[380px]" style={{ borderInlineStart: `3px solid ${color[t.kind]}` }}>
            <I size={16} color={color[t.kind]} />
            <span className="text-[13px] text-ink">{t.text}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Stat({ label, value, sub, icon, accent, mono = true }: { label: string; value: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode; accent?: string; mono?: boolean }) {
  return (
    <div className="card px-4 py-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] text-muted font-medium">{label}</span>
        {icon && <span className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: (accent ?? "#2563EB") + "14", color: accent ?? "#2563EB" }}>{icon}</span>}
      </div>
      <div className={cx("text-[26px] font-semibold tracking-tight mt-1 text-ink", mono && "mono")}>{value}</div>
      {sub && <div className="text-[12px] text-muted mt-0.5">{sub}</div>}
    </div>
  );
}

export function SimTag({ kind }: { kind: "ai" | "math" }) {
  return kind === "ai" ? (
    <Chip color="#7C3AED"><span className="w-1.5 h-1.5 rounded-full bg-agent" />ממצא AI מדומה</Chip>
  ) : (
    <Chip color="#0F766E"><span className="w-1.5 h-1.5 rounded-full" style={{ background: "#0F766E" }} />חישוב מתמטי מקומי</Chip>
  );
}

export function Disclaimer({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <div className={cx("flex items-start gap-2 rounded-lg border border-line bg-surface-2/60 px-3 py-2 text-[12.5px] text-muted", className)}>
      <Info size={14} className="mt-0.5 shrink-0" />
      <span>{children ?? "הציון מייצג את עוצמת הטיעון במודל המתמטי ואינו מייצג הסתברות להרשעה או לזיכוי."}</span>
    </div>
  );
}

export function Empty({ icon, title, sub, action }: { icon: React.ReactNode; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6">
      <div className="w-11 h-11 rounded-xl bg-surface-2 text-muted flex items-center justify-center mb-3">{icon}</div>
      <div className="text-[14.5px] font-semibold">{title}</div>
      {sub && <div className="text-[13px] text-muted mt-1 max-w-sm">{sub}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
