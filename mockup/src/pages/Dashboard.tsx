import { AlertTriangle, ArrowLeft, Bot, CheckCircle2, FileSearch, Gavel, Network, Plus, ShieldAlert, Sparkles } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, PageHeader, Stat, cx } from "../components/ui";
import { CASES, CASE_STATUS, EDGES, ARGS } from "../data/case";
import { AGENTS } from "../data/sim";
import { MiniGraph } from "../components/ArgGraph";
import Verdict from "../components/Verdict";
import { ORIGINAL, ROOT_ORIG } from "../engine/model";

const ACTIVITY = [
  { agent: "critic", text: "סימן 3 קשרים הדורשים בדיקה אנושית", case: "DEMO-2026-001", t: "14:32" },
  { agent: "evidence", text: "זיהה תלות בין 3 פריטי ראיה (מקור משותף)", case: "DEMO-2026-001", t: "14:31" },
  { agent: "strategy", text: "דירג 4 טיעונים קריטיים — עדות הראייה בראש", case: "DEMO-2026-001", t: "14:32" },
  { agent: "defense", text: "חילץ 11 טענות הגנה", case: "DEMO-2026-003", t: "14:20" },
  { agent: "legal", text: "קישר 6 הלכות פסוקות לגרף הטיעונים", case: "DEMO-2026-002", t: "אתמול" },
];

export default function Dashboard() {
  const { go, status, select, approved } = useApp();
  const sup = EDGES.filter((e) => e.type === "support").length;
  const att = EDGES.length - sup;
  const review = ARGS.filter((a) => a.review && !approved[a.id]);
  const rows = CASES.map((c) => (c.demo ? { ...c, status: status === "running" ? ("running" as const) : c.status } : c));
  return (
    <div>
      <PageHeader title="סקירה כללית" sub="ניהול וניתוח תיקים משפטיים באמצעות בינה מלאכותית"
        actions={<Button variant="primary" icon={<Plus size={16} />} onClick={() => go("new")}>ניתוח תיק חדש</Button>} />

      <div className="grid grid-cols-4 gap-4 mb-5">
        <Stat label="תיקים שנותחו" value="128" sub={<span><b className="text-support">+12</b> החודש</span>} icon={<Gavel size={15} />} />
        <Stat label="טיעונים שחולצו" value="3,412" sub="ממוצע 26.7 לתיק" icon={<Network size={15} />} accent="#7C3AED" />
        <Stat label="ראיות שנבדקו" value="1,086" sub={<span><b className="text-verified">71%</b> עם ביסוס מלא במסמך</span>} icon={<FileSearch size={15} />} accent="#059669" />
        <Stat label="נקודות תורפה שזוהו" value="214" sub={<span><b className="text-warn">19</b> ממתינות לבדיקה אנושית</span>} icon={<ShieldAlert size={15} />} accent="#D97706" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5">
        <div className="space-y-5 min-w-0">
          <Card title="תיקים אחרונים" sub="כל התיקים בגרסת ההדגמה בדיוניים" pad={false} action={<Button size="sm" variant="ghost" onClick={() => go("cases")}>כל התיקים <ArrowLeft size={14} /></Button>}>
            <div className="overflow-x-auto"><table className="w-full text-[13px]">
              <thead><tr className="text-[11.5px] text-muted border-b border-line">
                {["שם התיק", "מס' תיק", "אורך", "טיעונים", "ממצאים קריטיים", "סטטוס", "עדכון אחרון", ""].map((h) => <th key={h} className="text-right font-medium px-4 py-2.5">{h}</th>)}
              </tr></thead>
              <tbody>
                {rows.slice(0, 5).map((c) => (
                  <tr key={c.id} className="border-b border-line/60 last:border-0 hover:bg-surface-2/60">
                    <td className="px-4 py-3 font-medium">{c.name}{c.demo && <Chip className="mr-2 text-brand border-brand/30 bg-brand/5">תיק הדגמה</Chip>}</td>
                    <td className="px-4 mono text-[12px] text-muted whitespace-nowrap">{c.number}</td>
                    <td className="px-4 mono text-[12.5px] whitespace-nowrap">{c.pages} עמ'</td>
                    <td className="px-4 mono">{c.args ?? "—"}</td>
                    <td className="px-4">{c.critical ? <span className={cx("mono font-semibold", c.critical >= 4 ? "text-attack" : "text-warn")}>{c.critical}</span> : <span className="text-faint">—</span>}</td>
                    <td className="px-4"><span className={cx("inline-flex items-center h-6 px-2 rounded-md border text-[11.5px] font-medium", CASE_STATUS[c.status].cls)}>{c.status === "running" && <span className="w-1.5 h-1.5 rounded-full bg-brand blink ml-1.5" />}{CASE_STATUS[c.status].label}</span></td>
                    <td className="px-4 text-muted text-[12.5px]">{c.updated}</td>
                    <td className="px-4 text-left"><Button size="sm" onClick={() => go(c.demo ? "map" : "cases")}>פתח תיק</Button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          </Card>

          <div className="grid grid-cols-2 gap-5">
            <Card title="תצוגה מקדימה — מפת הטיעונים" sub="DEMO-2026-001 · 20 טיעונים · 19 קשרים" action={<Button size="sm" variant="ghost" onClick={() => go("map")}>פתח <ArrowLeft size={14} /></Button>}>
              <button className="w-full cursor-pointer" onClick={() => go("map")}><MiniGraph args={ARGS} edges={EDGES} strengths={ORIGINAL} height={210} /></button>
              <Verdict value={ROOT_ORIG} size="sm" className="mt-3" />
            </Card>
            <Card title="התפלגות קשרי הטיעונים" sub="תמיכה מול תקיפה בתיק ההדגמה">
              <div className="flex items-center gap-4">
                <div className="w-[150px] h-[150px] ltr">
                  <ResponsiveContainer><PieChart>
                    <Pie data={[{ n: "תמיכה", v: sup }, { n: "תקיפה", v: att }]} dataKey="v" nameKey="n" innerRadius={46} outerRadius={70} paddingAngle={3} stroke="none">
                      <Cell fill="#16A34A" /><Cell fill="#DC2626" />
                    </Pie><Tooltip />
                  </PieChart></ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-3">
                  {[{ l: "קשרי תמיכה", v: sup, c: "#16A34A" }, { l: "קשרי תקיפה", v: att, c: "#DC2626" }].map((x) => (
                    <div key={x.l}>
                      <div className="flex justify-between text-[13px]"><span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: x.c }} />{x.l}</span><b className="mono">{x.v}</b></div>
                      <div className="h-1.5 rounded-full bg-surface-2 mt-1.5"><div className="h-full rounded-full" style={{ width: `${(x.v / EDGES.length) * 100}%`, background: x.c }} /></div>
                    </div>
                  ))}
                  <div className="text-[12px] text-muted pt-1 border-t border-line">טיעוני תביעה: <b className="mono text-ink">{ARGS.filter((a) => a.side === "prosecution").length}</b> · טיעוני הגנה: <b className="mono text-ink">{ARGS.filter((a) => a.side === "defense").length}</b></div>
                </div>
              </div>
            </Card>
          </div>
        </div>

        <div className="space-y-5">
          <Card title="פעילות AI אחרונה" action={<Bot size={16} className="text-agent" />} pad={false}>
            <div className="divide-y divide-line/60">
              {ACTIVITY.map((a, i) => {
                const ag = AGENTS.find((x) => x.id === a.agent)!;
                return (
                  <div key={i} className="px-4 py-2.5 flex gap-3">
                    <span className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: ag.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px]"><b className="font-semibold ltr inline-block">{ag.name}</b> {a.text}</div>
                      <div className="text-[11.5px] text-muted mono mt-0.5">{a.case} · {a.t}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card title="דורשים בדיקה אנושית" sub={`${review.length} טיעונים סומנו על ידי הסוכנים`} action={<AlertTriangle size={16} className="text-warn" />} pad={false}>
            <div className="divide-y divide-line/60">
              {review.length === 0 && <div className="px-4 py-6 text-center text-[13px] text-muted flex items-center justify-center gap-2"><CheckCircle2 size={16} className="text-verified" />כל הטיעונים אושרו</div>}
              {review.map((a) => (
                <button key={a.id} onClick={() => { select(a.id); go("map"); }} className="w-full px-4 py-2.5 flex items-center gap-3 text-right hover:bg-surface-2/60 cursor-pointer">
                  <span className="mono text-[11.5px] text-muted w-8">{a.id}</span>
                  <span className="flex-1 text-[13px] truncate">{a.title}</span>
                  <span className="text-[11px] text-warn">לבדיקה</span>
                </button>
              ))}
            </div>
          </Card>
          <div className="rounded-[10px] border border-agent/25 bg-agent/5 p-4">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-agent"><Sparkles size={15} />החידוש במערכת</div>
            <p className="text-[12.5px] text-ink/80 mt-1.5 leading-relaxed">סוכני AI מתמחים מחלצים ומבקרים טיעונים, ומנוע מתמטי פורמלי (QBAF + DF-QuAD) מחשב את עוצמתם באופן שקוף, דטרמיניסטי וניתן לסימולציה.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
