import { useEffect, useMemo, useRef, useState } from "react";
import { Check, FileText, FlaskConical, Loader2, Network, Plus, Send, Sparkles, Trash2 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, Disclaimer, PageHeader, SimTag, cx } from "../components/ui";
import { QUESTIONS, TOOL_STEPS, answer, type Finding, type QId } from "../data/strategy";
import { ARGS } from "../data/case";
import { RANKED } from "../engine/model";
import { fmtDelta } from "../engine/dfquad";

const SEV = { critical: { l: "קריטי", c: "#DC2626" }, high: { l: "גבוה", c: "#D97706" }, medium: { l: "בינוני", c: "#2563EB" } };

function FindingCard({ f }: { f: Finding }) {
  const { select, go, applyPreset, setScenario, addToReport, reportItems, toast } = useApp();
  const inReport = reportItems.includes(f.id);
  return (
    <div className="card p-4 fade-up" style={{ borderInlineStart: `3px solid ${SEV[f.severity].c}` }}>
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2"><Chip color={SEV[f.severity].c}>{SEV[f.severity].l}</Chip><SimTag kind="ai" /></div>
          <div className="text-[15px] font-bold mt-2" style={{ fontFamily: "var(--font-he)" }}>{f.title}</div>
          <p className="text-[13px] text-ink/85 mt-1 leading-relaxed">{f.body}</p>
        </div>
        <div className="text-left shrink-0 rounded-lg bg-surface-2 px-3 py-2">
          <div className={cx("mono text-[22px] font-semibold", f.impact < 0 ? "text-attack" : "text-support")}>{fmtDelta(f.impact)}</div>
          <div className="text-[10.5px] text-muted max-w-[120px]">{f.impactLabel}</div>
          <div className="text-[10px] text-[#0F766E] mt-0.5">חישוב מקומי</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3 text-[12px]">
        <div><div className="text-muted mb-1">ראיות רלוונטיות</div><div className="flex flex-wrap gap-1">{f.evidence.length ? f.evidence.map((e) => <Chip key={e} className="mono text-muted border-line">{e}</Chip>) : <span className="text-faint">—</span>}</div></div>
        <div><div className="text-muted mb-1">מקורות במסמך</div><div className="flex flex-wrap gap-1">{f.sources.map((s, i) => <Chip key={i} className="text-muted border-line">{s}</Chip>)}</div></div>
      </div>
      <div className="mt-3 rounded-lg border border-line bg-surface-2/50 px-3 py-2 text-[12.5px]"><b>פעולה מומלצת לבדיקה אנושית: </b>{f.action}</div>
      <div className="flex gap-1.5 mt-3">
        <Button size="sm" icon={<Network size={13} />} onClick={() => { select(f.nodeId); go("map"); }}>הצג בגרף</Button>
        <Button size="sm" icon={<FileText size={13} />} onClick={() => { select(f.nodeId); go("map"); toast(`מקור: ${f.sources[0]}`); }}>עבור למקור</Button>
        <Button size="sm" variant="agent" icon={<FlaskConical size={13} />} onClick={() => { if (f.preset) applyPreset(f.preset); else setScenario({ removed: [f.nodeId], overrides: {}, hypos: [] }); go("whatif"); }}>הפעל סימולציה</Button>
        <Button size="sm" variant={inReport ? "subtle" : "secondary"} disabled={inReport} icon={inReport ? <Check size={13} /> : <Plus size={13} />} onClick={() => { addToReport(f.id); toast("הממצא נוסף לדו\"ח", "success"); }}>{inReport ? "בדו\"ח" : "הוסף לדו\"ח"}</Button>
      </div>
    </div>
  );
}

export default function Strategy() {
  const { thread, ask, clearThread } = useApp();
  const [focus, setFocus] = useState<number | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [thread]);
  const lastDone = [...thread].reverse().find((m) => m.done);
  const shown = thread.find((m) => m.id === focus && m.done) ?? lastDone;
  const result = useMemo(() => (shown ? answer(shown.qid) : null), [shown]);
  const chart = RANKED.slice(0, 8).map(([id, v]) => ({ id, name: `${id} · ${ARGS.find((a) => a.id === id)!.title}`, v: +(v).toFixed(3) }));

  return (
    <div>
      <PageHeader title="ניתוח אסטרטגי באמצעות AI" sub="Strategy Agent משתמש בכלים — קריאת הגרף, סימולציות DF-QuAD ודירוג השפעה — כדי לענות על שאלות" badge={<SimTag kind="ai" />} />
      <div className="grid grid-cols-1 xl:grid-cols-[400px_minmax(0,1fr)] gap-5">
        <Card pad={false} className="flex flex-col h-[calc(100vh-170px)] min-h-[560px]">
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-line">
            <span className="w-8 h-8 rounded-lg bg-agent/10 text-agent flex items-center justify-center"><Sparkles size={16} /></span>
            <div className="flex-1"><div className="text-[14px] font-semibold ltr text-right">Strategy Agent</div><div className="text-[11.5px] text-muted">מחובר לגרף DEMO-2026-001 · 20 טיעונים</div></div>
            {thread.length > 0 && <button onClick={clearThread} className="text-faint hover:text-ink cursor-pointer" title="נקה שיחה"><Trash2 size={15} /></button>}
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {thread.length === 0 && (
              <div className="text-center py-6"><div className="w-11 h-11 rounded-xl bg-agent/10 text-agent mx-auto flex items-center justify-center"><Sparkles size={20} /></div><div className="text-[14px] font-semibold mt-2">שאלו את הסוכן האסטרטגי</div><div className="text-[12.5px] text-muted mt-1">בחרו שאלה מוגדרת מראש למטה</div></div>
            )}
            {thread.map((m) => {
              const qq = QUESTIONS.find((x) => x.id === m.qid)!;
              return (
                <div key={m.id} className="space-y-2">
                  <div className="flex justify-start"><div className="max-w-[85%] rounded-xl rounded-tr-sm bg-brand text-white px-3.5 py-2 text-[13px]">{qq.q}</div></div>
                  <button onClick={() => setFocus(m.id)} className={cx("w-full text-right rounded-xl border px-3.5 py-2.5 cursor-pointer transition-colors", shown?.id === m.id ? "border-agent/40 bg-agent/5" : "border-line bg-surface hover:bg-surface-2")}>
                    <div className="space-y-1">
                      {TOOL_STEPS.map((s, i) => {
                        const done = i < m.step, cur = i === m.step && !m.done;
                        if (i > m.step) return null;
                        return <div key={s} className={cx("flex items-center gap-2 text-[12px] ltr justify-end", done ? "text-ink" : "text-muted")}>{s}{done ? <Check size={13} className="text-verified" /> : cur ? <Loader2 size={13} className="animate-spin text-agent" /> : null}</div>;
                      })}
                    </div>
                    {m.done && <div className="text-[12.5px] text-ink/85 mt-2 pt-2 border-t border-line leading-relaxed">{answer(m.qid).summary}</div>}
                  </button>
                </div>
              );
            })}
            <div ref={end} />
          </div>
          <div className="border-t border-line p-3 space-y-1.5" data-tour="strategy-questions">
            {QUESTIONS.map((x) => (
              <button key={x.id} onClick={() => ask(x.id as QId)} className="w-full flex items-center gap-2 text-right rounded-lg border border-line px-3 py-2 text-[12.5px] hover:border-agent/40 hover:bg-agent/5 cursor-pointer">
                <Send size={12} className="text-agent rotate-180" /><span className="flex-1">{x.q}</span>
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-4 min-w-0" data-tour="strategy-findings">
          <div className="rounded-lg border border-agent/25 bg-agent/5 px-3.5 py-2.5 text-[12.5px] text-ink/85 flex items-center gap-2"><Sparkles size={14} className="text-agent" />ממצאים אלה מבוססים על המודל המתמטי ועל ניתוח AI מדומה, ונועדו לתמוך בשיקול דעת מקצועי — לא להחליף אותו. כל ממצא דורש בדיקה אנושית.</div>
          {!result && (
            <Card><div className="py-12 text-center text-muted text-[13px]">{thread.length ? <span className="flex items-center justify-center gap-2"><Loader2 size={15} className="animate-spin text-agent" />הסוכן מנתח…</span> : "תוצאות הניתוח יוצגו כאן"}</div></Card>
          )}
          {result && result.findings.map((f) => <FindingCard key={f.id} f={f} />)}
          <Card title="דירוג השפעת הטיעונים על הטענה המרכזית" sub="השפעה נגדית: עוצמת הטענה המרכזית עם הטיעון פחות עוצמתה בלעדיו" action={<SimTag kind="math" />}>
            <div className="h-[300px] ltr">
              <ResponsiveContainer>
                <BarChart data={chart} layout="vertical" margin={{ left: 0, right: 10, top: 5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" horizontal={false} />
                  <XAxis type="number" domain={[-0.35, 0.35]} tickFormatter={(v) => v.toFixed(1)} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                  <YAxis type="category" dataKey="name" orientation="right" width={230} tick={{ fontSize: 12, fill: "var(--ink)" }} />
                  <ReferenceLine x={0} stroke="var(--faint)" />
                  <Tooltip formatter={(v: number) => fmtDelta(v, 3)} contentStyle={{ direction: "rtl", fontSize: 12 }} />
                  <Bar dataKey="v" radius={3}>{chart.map((c) => <Cell key={c.id} fill={c.v > 0 ? "#16A34A" : "#DC2626"} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex gap-4 text-[11.5px] text-muted mt-1"><span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-support" />מחזק את הטענה המרכזית</span><span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-attack" />מחליש את הטענה המרכזית</span></div>
          </Card>
          <Disclaimer />
        </div>
      </div>
    </div>
  );
}
