import { useState } from "react";
import { Download, MessageSquareText, X } from "lucide-react";
import { useApp, type Priority } from "../state/AppContext";
import { FEATURES, ROUTE_LABEL, type Route } from "../data/features";
import { Button, cx } from "./ui";
import { exportFeedback } from "../pages/Settings";

const P: { v: Priority; l: string; c: string }[] = [
  { v: "must", l: "חובה", c: "#DC2626" }, { v: "nice", l: "רצוי", c: "#D97706" }, { v: "no", l: "לא נדרש", c: "#64748B" },
];

/** Drawer that lets the supervisor rate each feature of each screen — the output feeds the requirements list. */
export default function FeedbackPanel() {
  const { feedbackOpen, setFeedbackOpen, route, feedback, setFeedback, toast } = useApp();
  const [view, setView] = useState<Route | "all">("all");
  if (!feedbackOpen) return null;
  const routes = (view === "all" ? [route, ...(Object.keys(FEATURES) as Route[]).filter((r) => r !== route)] : [view]) as Route[];
  const total = Object.values(FEATURES).flat().length;
  const rated = Object.values(feedback).filter((f) => f.priority).length;
  return (
    <div className="fixed inset-0 z-[65] no-print" onMouseDown={() => setFeedbackOpen(false)}>
      <div className="absolute inset-0 bg-navy/20" />
      <aside className="absolute top-0 bottom-0 left-0 w-[440px] bg-surface border-r border-line shadow-2xl flex flex-col fade-up" onMouseDown={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-line">
          <div className="flex items-center gap-2"><MessageSquareText size={18} className="text-brand" /><div className="text-[15px] font-semibold flex-1">משוב מנחה — דירוג דרישות</div><button onClick={() => setFeedbackOpen(false)} className="text-muted hover:text-ink cursor-pointer"><X size={18} /></button></div>
          <p className="text-[12.5px] text-muted mt-1.5 leading-relaxed">סמנו לכל יכולת שמוצגת ב-Mock אם היא חובה, רצויה או לא נדרשת. המשוב נשמר בדפדפן ומיוצא כרשימת דרישות לצוות.</p>
          <div className="flex items-center gap-2 mt-3">
            <div className="flex-1 h-1.5 rounded-full bg-surface-2 ltr"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(rated / total) * 100}%` }} /></div>
            <span className="mono text-[11.5px] text-muted">{rated}/{total}</span>
          </div>
          <select value={view} onChange={(e) => setView(e.target.value as Route | "all")} className="mt-3 w-full h-8 rounded-md border border-line bg-surface px-2 text-[12.5px] outline-none">
            <option value="all">כל המסכים (המסך הנוכחי ראשון)</option>
            {(Object.keys(FEATURES) as Route[]).map((r) => <option key={r} value={r}>{ROUTE_LABEL[r]}</option>)}
          </select>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {routes.map((r) => (
            <div key={r} className="mb-4">
              <div className={cx("text-[12px] font-semibold mb-1.5", r === route ? "text-brand" : "text-muted")}>{ROUTE_LABEL[r]}{r === route && " · המסך הנוכחי"}</div>
              {FEATURES[r].map((f) => {
                const cur = feedback[f.id] ?? {};
                return (
                  <div key={f.id} className="rounded-lg border border-line p-2.5 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="flex-1 text-[13px]">{f.label}</span>
                      <div className="flex gap-1">
                        {P.map((p) => (
                          <button key={p.v} onClick={() => setFeedback(f.id, { priority: cur.priority === p.v ? undefined : p.v })}
                            className="h-6 px-2 rounded-md border text-[11.5px] font-medium cursor-pointer transition-colors"
                            style={cur.priority === p.v ? { background: p.c, color: "#fff", borderColor: p.c } : { borderColor: "var(--line)", color: "var(--muted)" }}>{p.l}</button>
                        ))}
                      </div>
                    </div>
                    <input value={cur.note ?? ""} onChange={(e) => setFeedback(f.id, { note: e.target.value })} placeholder="הערה (אופציונלי)" className="mt-1.5 w-full h-7 rounded border border-transparent hover:border-line focus:border-brand bg-surface-2/60 px-2 text-[12px] outline-none" />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="p-4 border-t border-line flex gap-2">
          <Button variant="primary" icon={<Download size={15} />} onClick={() => exportFeedback(feedback, toast)}>ייצוא רשימת דרישות</Button>
          <Button onClick={() => setFeedbackOpen(false)}>סגור</Button>
        </div>
      </aside>
    </div>
  );
}
