import { Scale } from "lucide-react";
import { fmt, fmtDelta } from "../engine/dfquad";
import { cx } from "./ui";

export function verdictOf(v: number) {
  if (v >= 0.55) return { label: "המודל נוטה לעמדת התביעה", short: "נוטה לתביעה", color: "#DC2626" };
  if (v <= 0.45) return { label: "המודל נוטה לעמדת ההגנה", short: "נוטה להגנה", color: "#2563EB" };
  return { label: "מאזן הטיעונים אינו מכריע", short: "לא מוכרע", color: "#D97706" };
}

/** Balance meter for the root claim: 0 = defense position prevails, 1 = prosecution position prevails. */
export default function Verdict({ value, compare, className, size = "md" }: { value: number; compare?: number; className?: string; size?: "sm" | "md" }) {
  const v = verdictOf(value);
  return (
    <div className={cx("rounded-lg border border-line bg-surface p-3", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: v.color + "14", color: v.color }}><Scale size={15} /></span>
          <div>
            <div className={cx("font-semibold", size === "sm" ? "text-[13px]" : "text-[14px]")} style={{ color: v.color }}>{v.label}</div>
            <div className="text-[11.5px] text-muted">עוצמת הטענה המרכזית לפי DF-QuAD</div>
          </div>
        </div>
        <div className="text-left">
          <div className="mono text-[22px] font-semibold leading-none">{fmt(value)}</div>
          {compare !== undefined && Math.abs(value - compare) > 0.004 && (
            <div className={cx("mono text-[12px] font-semibold mt-1", value < compare ? "text-attack" : "text-support")}>{fmtDelta(value - compare)}</div>
          )}
        </div>
      </div>
      <div className="relative mt-3 ltr">
        <div className="h-2 rounded-full" style={{ background: "linear-gradient(90deg, #2563EB33, #E2E8F0 45%, #E2E8F0 55%, #DC262633)" }} />
        <div className="absolute top-[-3px] h-[14px] w-[2px] bg-faint left-1/2" />
        {compare !== undefined && <div className="absolute top-[-4px] w-3 h-4 rounded-sm border-2 border-faint bg-surface -translate-x-1/2 transition-all" style={{ left: `${compare * 100}%` }} title="מקורי" />}
        <div className="absolute top-[-5px] w-[18px] h-[18px] rounded-full border-[3px] border-surface shadow -translate-x-1/2 transition-all duration-500" style={{ left: `${value * 100}%`, background: v.color }} />
        <div className="flex justify-between text-[11px] text-muted mt-2">
          <span>0.00 · עמדת ההגנה</span><span>0.50</span><span>עמדת התביעה · 1.00</span>
        </div>
      </div>
    </div>
  );
}
