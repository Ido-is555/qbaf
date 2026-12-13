import { useState } from "react";
import { ArrowLeft, Bot, CheckCircle2, ChevronDown, Clock, FastForward, FileText, Gavel, Library, Loader2, Network, Pause, Play, RefreshCcw, RotateCcw, Shield, ShieldCheck, Sigma, Sparkles, Swords, Trophy } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, PageHeader, Segmented, cx } from "../components/ui";
import { AGENTS, FEED, RUN_TOTAL, STAGES, agentState, type StageId } from "../data/sim";
import { ARGS, EDGES, EVIDENCE } from "../data/case";
import { ROOT_ORIG, CRITICAL } from "../engine/model";
import { fmt } from "../engine/dfquad";
import type { AgentId } from "../data/case";

const ICON: Record<AgentId, React.ElementType> = { prosecution: Gavel, defense: Shield, evidence: ShieldCheck, legal: Library, critic: Swords, strategy: Sparkles };
const STAGE_ICON: Record<StageId, React.ElementType> = { doc: FileText, parallel: Bot, graph: Network, critic: Swords, qbaf: Sigma, strategy: Sparkles, results: Trophy };
const clock = (start: number, offset: number) => new Date(start + offset).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
const secs = (ms: number) => (ms / 1000).toFixed(1) + "s";

function Workflow({ t, idle }: { t: number; idle: boolean }) {
  const loopActive = t >= 11200 && t < 12800;
  return (
    <div className="flex items-stretch gap-0" data-tour="workflow">
      {STAGES.map((s, i) => {
        const I = STAGE_ICON[s.id];
        const active = !idle && t >= s.start && t < s.end;
        const done = !idle && t >= s.end;
        const isPar = s.id === "parallel";
        return (
          <div key={s.id} className="flex items-center" style={{ flex: isPar ? 1.7 : 1 }}>
            <div className={cx("relative flex-1 rounded-lg border px-2.5 py-2 transition-all duration-300 h-full",
              active ? "border-agent bg-agent/5 shadow-[0_0_0_3px_rgba(124,58,237,.12)]" : done ? "border-verified/40 bg-verified/5" : "border-line bg-surface")}>
              <div className="flex items-center gap-1.5">
                <span className={cx("w-6 h-6 rounded-md flex items-center justify-center", active ? "bg-agent text-white" : done ? "bg-verified/15 text-verified" : "bg-surface-2 text-faint")}>
                  {active ? <Loader2 size={13} className="animate-spin" /> : done ? <CheckCircle2 size={13} /> : <I size={13} />}
                </span>
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold truncate">{s.label}</div>
                  <div className="text-[10.5px] text-muted truncate">{s.sub}</div>
                </div>
              </div>
              {isPar && (
                <div className="mt-2 space-y-1">
                  {(["prosecution", "defense", "evidence", "legal"] as AgentId[]).map((id) => {
                    const st = agentState(id, idle ? 0 : t);
                    const ag = AGENTS.find((a) => a.id === id)!;
                    return (
                      <div key={id} className="flex items-center gap-1.5">
                        <span className="text-[9.5px] w-14 truncate ltr text-left text-muted">{ag.name.split(" ")[0]}</span>
                        <div className="flex-1 h-1 rounded-full bg-surface-2 overflow-hidden ltr"><div className="h-full rounded-full transition-all duration-150" style={{ width: `${st.progress}%`, background: ag.color }} /></div>
                      </div>
                    );
                  })}
                </div>
              )}
              {s.id === "critic" && (
                <div className={cx("mt-1.5 text-[10px] rounded px-1.5 py-0.5 inline-flex items-center gap-1 transition-colors", loopActive ? "bg-warn/15 text-warn font-semibold" : t >= 12800 && !idle ? "bg-verified/10 text-verified" : "bg-surface-2 text-faint")}>
                  <RefreshCcw size={10} className={loopActive ? "animate-spin" : ""} /> לולאת משוב ← Evidence
                </div>
              )}
            </div>
            {i < STAGES.length - 1 && (
              <svg width="26" height="14" className="shrink-0 mx-0.5" viewBox="0 0 26 14">
                <line x1="24" y1="7" x2="4" y2="7" stroke={done ? "#059669" : active ? "#7C3AED" : "var(--line)"} strokeWidth="2" className={active ? "flow-line" : ""} />
                <path d="M6 3 L1 7 L6 11" fill="none" stroke={done ? "#059669" : active ? "#7C3AED" : "var(--line)"} strokeWidth="2" />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

function AgentCard({ id, t, idle }: { id: AgentId; t: number; idle: boolean }) {
  const [open, setOpen] = useState(false);
  const ag = AGENTS.find((a) => a.id === id)!;
  const I = ICON[id];
  const st = agentState(id, idle ? -1 : t);
  const label = { idle: "ממתין", running: "פועל", waiting: "ממתין", done: "הושלם" }[st.status];
  const reopened = id === "evidence" && st.status === "running" && t > 11000;
  return (
    <div className={cx("card p-3.5 transition-shadow", st.status === "running" && "shadow-md")} style={st.status === "running" ? { borderColor: ag.color + "66" } : undefined}>
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: ag.color + "15", color: ag.color }}><I size={18} /></span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold ltr">{ag.name}</span>
            <span className="flex-1" />
            <Chip color={st.status === "running" ? ag.color : st.status === "done" ? "#059669" : "#94A3B8"}>
              {st.status === "running" ? <span className="w-1.5 h-1.5 rounded-full blink" style={{ background: ag.color }} /> : st.status === "done" ? <CheckCircle2 size={11} /> : <Clock size={11} />}{label}
            </Chip>
          </div>
          <div className="text-[12px] text-muted">{ag.role}</div>
        </div>
      </div>
      <div className={cx("mt-3 text-[12.5px] min-h-[36px] leading-snug", st.status === "running" ? "text-ink" : "text-muted")}>
        {reopened && <span className="inline-flex items-center gap-1 text-warn font-semibold ml-1"><RefreshCcw size={11} />בקשת Critic:</span>}
        {st.task}
      </div>
      <div className="flex items-center gap-2 mt-2 ltr">
        <div className="flex-1 h-1.5 rounded-full bg-surface-2 overflow-hidden"><div className="h-full rounded-full transition-all duration-150" style={{ width: `${st.progress}%`, background: ag.color }} /></div>
        <span className="mono text-[11.5px] w-9 text-right">{Math.round(st.progress)}%</span>
      </div>
      <div className="flex items-center gap-4 mt-2.5 text-[11.5px] text-muted">
        <span className="flex items-center gap-1"><Clock size={11} /><span className="mono">{secs(st.elapsed)}</span></span>
        <span>{ag.findingsLabel}: <b className="mono text-ink">{st.findings}</b></span>
        <span className="flex-1" />
        <button onClick={() => setOpen(!open)} className="flex items-center gap-0.5 hover:text-ink cursor-pointer">יומן פעולות <ChevronDown size={13} className={cx("transition-transform", open && "rotate-180")} /></button>
      </div>
      {open && (
        <div className="mt-2 pt-2 border-t border-line space-y-1.5 fade-up">
          {st.logs.length === 0 && <div className="text-[12px] text-faint">אין פעולות עדיין</div>}
          {st.logs.map((l, i) => (
            <div key={i} className="flex gap-2 text-[12px]">
              <span className="mono text-faint w-11 shrink-0">{secs(l.t)}</span>
              <span className={cx(l.kind === "warn" && "text-warn", l.kind === "ok" && "text-verified", l.kind === "loop" && "text-agent font-medium")}>{l.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Agents() {
  const { status, elapsed, startClock, start, pause, resume, skip, restart, go, speed, setSpeed, sampleLoaded, loadSample } = useApp();
  const idle = status === "idle";
  const t = elapsed;
  const feed = idle ? [] : FEED.filter((f) => f.t <= t);
  const pct = Math.round((t / RUN_TOTAL) * 100);
  return (
    <div>
      <PageHeader title="מרכז הסוכנים החכמים" sub="ניתוח מקבילי של המסמך באמצעות סוכנים מתמחים"
        badge={<Chip color="#7C3AED">הרצה מדומה</Chip>}
        actions={
          <>
            <Segmented size="sm" value={String(speed)} onChange={(v) => setSpeed(Number(v))} options={[{ value: "1", label: "×1" }, { value: "1.5", label: "×1.5" }, { value: "2", label: "×2" }]} />
            {status === "running" && <Button icon={<Pause size={15} />} onClick={pause}>השהה</Button>}
            {status === "paused" && <Button icon={<Play size={15} />} onClick={resume}>המשך</Button>}
            <Button icon={<FastForward size={15} />} onClick={skip} disabled={status === "done"}>דלג לתוצאות</Button>
            <Button icon={<RotateCcw size={15} />} onClick={() => { if (!sampleLoaded) loadSample(); restart(); }}>{idle ? "הפעל ניתוח" : "הפעל מחדש"}</Button>
          </>
        } />

      <Card className="mb-5" title={<span className="flex items-center gap-2">זרימת העבודה <span className="text-muted font-normal text-[12px]">Document → Parallel Agents → Graph → Critic → QBAF Engine → Strategy Agent → Results</span></span>}
        action={<div className="flex items-center gap-2 text-[12px] text-muted"><span className="mono">{secs(t)} / {secs(RUN_TOTAL)}</span><div className="w-32 h-1.5 rounded-full bg-surface-2 overflow-hidden ltr"><div className="h-full bg-agent transition-all" style={{ width: `${idle ? 0 : pct}%` }} /></div></div>}>
        <Workflow t={t} idle={idle} />
      </Card>

      {idle && (
        <Card className="mb-5">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-agent/10 text-agent flex items-center justify-center"><Bot size={22} /></div>
            <div className="flex-1"><div className="font-semibold">הסוכנים מוכנים להפעלה</div><div className="text-[13px] text-muted">שישה סוכנים מתמחים ינתחו את {sampleLoaded ? "תיק הדוגמה" : "המסמך"} — ארבעה מהם במקביל.</div></div>
            <Button variant="agent" icon={<Play size={15} />} onClick={() => { if (!sampleLoaded) loadSample(); start(); }}>התחל ניתוח</Button>
          </div>
        </Card>
      )}

      {status === "done" && (
        <div className="card mb-5 p-4 border-verified/40 fade-up" style={{ background: "linear-gradient(90deg, rgba(5,150,105,.06), transparent)" }}>
          <div className="flex items-center gap-5">
            <div className="w-11 h-11 rounded-xl bg-verified/15 text-verified flex items-center justify-center"><CheckCircle2 size={22} /></div>
            <div className="flex-1">
              <div className="font-semibold text-[15px]">הניתוח הסתיים בהצלחה</div>
              <div className="text-[13px] text-muted">כל התוצאות להלן נגזרות ממודל אחד משותף; ממצאי הסוכנים מדומים, חישובי העוצמה מקומיים ודטרמיניסטיים.</div>
            </div>
            {[["טיעונים", ARGS.length], ["קשרים", EDGES.length], ["ראיות", EVIDENCE.length], ["קריטיים", CRITICAL.length], ["עוצמת טענה מרכזית", fmt(ROOT_ORIG)]].map(([k, v]) => (
              <div key={k as string} className="text-center px-2"><div className="mono text-[20px] font-semibold">{v}</div><div className="text-[11.5px] text-muted">{k}</div></div>
            ))}
            <Button variant="primary" onClick={() => go("map")} data-tour="to-map">מעבר למפת הטיעונים <ArrowLeft size={15} /></Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-5">
        <div className="grid grid-cols-3 gap-4 content-start">
          {AGENTS.map((a) => <AgentCard key={a.id} id={a.id} t={t} idle={idle} />)}
        </div>
        <Card title="פיד פעילות חי" sub={idle ? "ימולא עם תחילת הניתוח" : status === "paused" ? "מושהה" : "מתעדכן בזמן אמת"} pad={false} className="self-start">
          <div className="max-h-[520px] overflow-y-auto px-4 py-2" data-tour="feed">
            {feed.length === 0 && <div className="py-8 text-center text-[13px] text-faint">אין פעילות עדיין</div>}
            {[...feed].reverse().map((f, i) => {
              const ag = f.agent ? AGENTS.find((a) => a.id === f.agent) : null;
              const c = f.kind === "warn" ? "#D97706" : f.kind === "ok" ? "#059669" : f.kind === "loop" ? "#7C3AED" : f.kind === "math" ? "#0F766E" : ag?.color ?? "#64748B";
              return (
                <div key={f.t} className={cx("flex gap-2.5 py-2 border-b border-line/60 last:border-0", i === 0 && "fade-up")}>
                  <span className="mono text-[11.5px] text-muted pt-0.5 w-[58px] shrink-0">{clock(startClock, f.t)}</span>
                  <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: c }} />
                  <div className="text-[12.5px] leading-snug">
                    {ag && <span className="font-semibold ltr inline-block ml-1" style={{ color: ag.color }}>{ag.name}</span>}
                    {f.kind === "math" && <span className="font-semibold ml-1" style={{ color: c }}>QBAF Engine</span>}
                    {f.text}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
