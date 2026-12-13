import { useEffect, useRef, useState } from "react";
import { Bell, ChevronLeft, MessageSquareText, Moon, Search, Sun } from "lucide-react";
import { useApp } from "../state/AppContext";
import { CASE } from "../data/case";
import { ROUTE_LABEL, type Route } from "../data/features";
import { cx } from "../components/ui";
import { ORIGINAL } from "../engine/model";

const NOTIFS = [
  { t: "לפני 2 דק'", text: "Critic Agent סימן 3 קשרים לבדיקה אנושית", route: "map" as Route, color: "#EA580C" },
  { t: "לפני 5 דק'", text: "זוהתה תלות בין 3 פריטי ראיה (מקור משותף)", route: "evidence" as Route, color: "#D97706" },
  { t: "לפני 12 דק'", text: "תיק DEMO-2026-003 נמצא בניתוח", route: "cases" as Route, color: "#2563EB" },
  { t: "אתמול", text: "תיק DEMO-2026-002 ממתין לבדיקה אנושית", route: "cases" as Route, color: "#D97706" },
];

export default function Topbar() {
  const { route, go, dark, toggleDark, args, select, setFeedbackOpen, feedback } = useApp();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<"search" | "notif" | null>(null);
  const [read, setRead] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); (document.getElementById("global-search") as HTMLInputElement)?.focus(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  const results = q.trim() ? args.filter((a) => (a.title + a.text + a.id).includes(q.trim())).slice(0, 7) : [];
  const pages = q.trim() ? (Object.keys(ROUTE_LABEL) as Route[]).filter((r) => ROUTE_LABEL[r].includes(q.trim())) : [];
  const fbCount = Object.values(feedback).filter((f) => f.priority).length;

  return (
    <header ref={ref} className="no-print h-[60px] shrink-0 border-b border-line bg-surface/85 backdrop-blur flex items-center gap-4 px-5 relative z-30">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1 text-[11.5px] text-muted">
          <button className="hover:text-ink cursor-pointer" onClick={() => go("dashboard")}>ArguLens</button>
          <ChevronLeft size={12} />
          <button className="hover:text-ink cursor-pointer mono" onClick={() => go("map")}>{CASE.number}</button>
          <ChevronLeft size={12} />
          <span className="text-ink font-medium">{ROUTE_LABEL[route]}</span>
        </div>
        <div className="text-[14px] font-semibold truncate mt-0.5">{CASE.title}</div>
      </div>

      <div className="relative w-[300px]">
        <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint" />
        <input id="global-search" value={q} onChange={(e) => { setQ(e.target.value); setOpen("search"); }} onFocus={() => setOpen("search")}
          placeholder="חיפוש טיעון, ראיה או מסך…" className="w-full h-9 rounded-lg border border-line bg-surface-2 pr-9 pl-12 text-[13px] outline-none focus:border-brand focus:bg-surface" />
        <kbd className="absolute left-2.5 top-1/2 -translate-y-1/2 mono text-[10.5px] text-faint border border-line rounded px-1">Ctrl K</kbd>
        {open === "search" && (results.length > 0 || pages.length > 0) && (
          <div className="absolute top-11 inset-x-0 card shadow-xl p-1.5 fade-up">
            {pages.map((r) => (
              <button key={r} onClick={() => { go(r); setQ(""); setOpen(null); }} className="w-full text-right px-2.5 py-2 rounded-md hover:bg-surface-2 text-[13px] cursor-pointer">מעבר למסך: <b>{ROUTE_LABEL[r]}</b></button>
            ))}
            {results.map((a) => (
              <button key={a.id} onClick={() => { select(a.id); go("map"); setQ(""); setOpen(null); }} className="w-full flex items-center gap-2 text-right px-2.5 py-2 rounded-md hover:bg-surface-2 cursor-pointer">
                <span className="mono text-[11px] text-muted w-8">{a.id}</span>
                <span className="text-[13px] flex-1 truncate">{a.title}</span>
                <span className="mono text-[11.5px] text-muted">{ORIGINAL[a.id].toFixed(2)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <span className="hidden xl:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-warn/30 bg-warn/8 text-warn text-[11.5px] font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-warn" />מצב הדגמה | Demo Mode
        </span>
        <button onClick={() => setFeedbackOpen(true)} title="משוב מנחה — דירוג דרישות" className="relative h-9 px-2.5 rounded-lg text-muted hover:bg-surface-2 hover:text-ink flex items-center gap-1.5 text-[12.5px] cursor-pointer" data-tour="feedback-btn">
          <MessageSquareText size={17} /><span className="hidden 2xl:inline">משוב מנחה</span>
          {fbCount > 0 && <span className="mono text-[10px] px-1 rounded bg-brand text-white">{fbCount}</span>}
        </button>
        <div className="relative">
          <button onClick={() => { setOpen(open === "notif" ? null : "notif"); setRead(true); }} className="relative w-9 h-9 rounded-lg text-muted hover:bg-surface-2 hover:text-ink flex items-center justify-center cursor-pointer">
            <Bell size={17} />
            {!read && <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-attack ring-2 ring-surface" />}
          </button>
          {open === "notif" && (
            <div className="absolute top-11 left-0 w-[320px] card shadow-xl fade-up overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-line text-[13px] font-semibold">התראות</div>
              {NOTIFS.map((n, i) => (
                <button key={i} onClick={() => { go(n.route); setOpen(null); }} className="w-full flex gap-2.5 text-right px-3.5 py-2.5 hover:bg-surface-2 border-b border-line/60 last:border-0 cursor-pointer">
                  <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: n.color }} />
                  <span className="flex-1"><span className="block text-[13px]">{n.text}</span><span className="text-[11.5px] text-muted">{n.t}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button onClick={toggleDark} title={dark ? "מצב בהיר" : "מצב כהה"} className="w-9 h-9 rounded-lg text-muted hover:bg-surface-2 hover:text-ink flex items-center justify-center cursor-pointer">
          {dark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <div className={cx("w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-white text-[12px] font-semibold flex items-center justify-center mr-1")} title="משתמש הדגמה">מד</div>
      </div>
    </header>
  );
}
