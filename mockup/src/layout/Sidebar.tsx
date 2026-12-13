import { Activity, Bot, ChevronsLeft, ChevronsRight, FilePlus2, FileText, FlaskConical, FolderOpen, LayoutDashboard, Library, Network, Presentation, Settings, ShieldCheck, Sparkles } from "lucide-react";
import { useApp } from "../state/AppContext";
import type { Route } from "../data/features";
import { ROUTE_LABEL } from "../data/features";
import { LogoMark, LogoWord } from "../components/Logo";
import { cx } from "../components/ui";
import { EVIDENCE } from "../data/case";

const GROUPS: { title: string; items: { r: Route; icon: React.ElementType }[] }[] = [
  { title: "ניהול", items: [{ r: "dashboard", icon: LayoutDashboard }, { r: "cases", icon: FolderOpen }, { r: "new", icon: FilePlus2 }] },
  { title: "ניתוח", items: [{ r: "agents", icon: Bot }, { r: "map", icon: Network }, { r: "evidence", icon: ShieldCheck }, { r: "knowledge", icon: Library }] },
  { title: "תובנות וסימולציה", items: [{ r: "strategy", icon: Sparkles }, { r: "whatif", icon: FlaskConical }, { r: "sensitivity", icon: Activity }, { r: "report", icon: FileText }] },
];

export default function Sidebar() {
  const { route, go, collapsed, setCollapsed, status, evDecision, startTour } = useApp();
  const pending = EVIDENCE.filter((e) => (e.status === "contradiction" || e.dependency === "derived") && !evDecision[e.id]).length;
  return (
    <aside className={cx("no-print shrink-0 h-full border-l border-line bg-surface flex flex-col transition-all duration-200", collapsed ? "w-[68px]" : "w-[244px]")}>
      <div className={cx("h-[60px] flex items-center border-b border-line gap-2.5", collapsed ? "justify-center" : "px-4")}>
        <LogoMark />
        {!collapsed && <LogoWord />}
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2.5">
        {GROUPS.map((g) => (
          <div key={g.title} className="mb-3">
            {!collapsed && <div className="px-2.5 mb-1 text-[11px] font-semibold text-faint tracking-wide">{g.title}</div>}
            {g.items.map(({ r, icon: I }) => {
              const active = route === r;
              return (
                <button key={r} onClick={() => go(r)} title={collapsed ? ROUTE_LABEL[r] : undefined} data-tour={`nav-${r}`}
                  className={cx("relative w-full flex items-center gap-2.5 rounded-lg h-9 mb-0.5 text-[13.5px] transition-colors cursor-pointer",
                    collapsed ? "justify-center" : "px-2.5",
                    active ? "bg-brand/10 text-brand font-semibold" : "text-muted hover:bg-surface-2 hover:text-ink")}>
                  {active && <span className="absolute right-0 top-1.5 bottom-1.5 w-[3px] rounded-l bg-brand" />}
                  <I size={17} strokeWidth={active ? 2.2 : 1.9} />
                  {!collapsed && <span className="flex-1 text-right">{ROUTE_LABEL[r]}</span>}
                  {!collapsed && r === "agents" && status === "running" && <span className="w-2 h-2 rounded-full bg-agent blink" />}
                  {!collapsed && r === "evidence" && pending > 0 && <span className="mono text-[10.5px] px-1.5 rounded bg-warn/15 text-warn">{pending}</span>}
                </button>
              );
            })}
          </div>
        ))}
        <button onClick={() => go("settings")} className={cx("w-full flex items-center gap-2.5 rounded-lg h-9 text-[13.5px] cursor-pointer", collapsed ? "justify-center" : "px-2.5", route === "settings" ? "bg-brand/10 text-brand font-semibold" : "text-muted hover:bg-surface-2 hover:text-ink")}>
          <Settings size={17} />{!collapsed && <span>{ROUTE_LABEL.settings}</span>}
        </button>
      </nav>
      <div className="p-2.5 border-t border-line space-y-1.5">
        <button onClick={startTour} className={cx("w-full flex items-center gap-2 rounded-lg h-10 bg-navy text-white text-[13px] font-semibold hover:bg-slate-800 cursor-pointer dark:bg-brand", collapsed ? "justify-center" : "px-3")} title="מצב הצגה למרצה">
          <Presentation size={16} />{!collapsed && "מצב הצגה למרצה"}
        </button>
        <button onClick={() => setCollapsed(!collapsed)} className={cx("w-full flex items-center gap-2 rounded-lg h-8 text-[12.5px] text-muted hover:bg-surface-2 cursor-pointer", collapsed ? "justify-center" : "px-3")}>
          {collapsed ? <ChevronsLeft size={16} /> : <ChevronsRight size={16} />}{!collapsed && "כווץ תפריט"}
        </button>
      </div>
    </aside>
  );
}
