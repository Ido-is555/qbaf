import { useMemo, useState } from "react";
import { Activity, Loader2, Play } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, Disclaimer, PageHeader, SimTag, Stat, cx } from "../components/ui";
import { ARGS, ROOT } from "../data/case";
import { PRESETS, RANKED, scenarioRoot, sensitivity, ROOT_ORIG, type SensConfig } from "../engine/model";
import { fmt, fmtDelta } from "../engine/dfquad";
import { verdictOf } from "../components/Verdict";

const COLORS = ["#7C3AED", "#2563EB", "#DC2626", "#059669"];
const T = (id: string) => ARGS.find((a) => a.id === id)!.title;

export default function Sensitivity() {
  const { toast } = useApp();
  const [target, setTarget] = useState(ROOT);
  const [params, setParams] = useState<string[]>(RANKED.slice(0, 6).map(([id]) => id).concat(["P2", "P3"]).filter((v, i, a) => a.indexOf(v) === i));
  const [range, setRange] = useState(0.2);
  const [n, setN] = useState(1000);
  const [seed, setSeed] = useState(42);
  const [cfg, setCfg] = useState<SensConfig>({ target: ROOT, params, range: 0.2, n: 1000, seed: 42 });
  const [loading, setLoading] = useState(false);
  const res = useMemo(() => sensitivity(cfg), [cfg]);
  const runIt = () => { setLoading(true); setTimeout(() => { setCfg({ target, params, range, n, seed }); setLoading(false); toast(`הושלמו ${n.toLocaleString()} סימולציות (seed=${seed})`, "success"); }, 650); };
  const stab = res.std < 0.03 ? { l: "יציב", c: "#059669" } : res.std < 0.07 ? { l: "יציבות בינונית", c: "#D97706" } : { l: "רגיש", c: "#DC2626" };
  const top = res.tornado.slice(0, 2);
  const crossShare = cfg.target === ROOT ? res.samples.filter((s) => (s > 0.5) !== (res.orig > 0.5)).length / res.samples.length : 0;
  const scen = [{ name: "מקורי", v: ROOT_ORIG }, ...PRESETS.map((p) => ({ name: p.name, v: scenarioRoot(p) }))];

  return (
    <div>
      <PageHeader title="ניתוח רגישות ויציבות המודל" sub="סימולציית Monte Carlo עם seed קבוע — שינוי אקראי של ציוני בסיס בטווח מוגדר" badge={<SimTag kind="math" />} />
      <Card className="mb-5">
        <div className="grid grid-cols-[220px_1fr_190px_150px_120px_auto] gap-4 items-end">
          <label className="text-[12.5px] text-muted">טיעון מטרה
            <select value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink outline-none">
              {ARGS.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.title}</option>)}
            </select>
          </label>
          <div className="text-[12.5px] text-muted">פרמטרים משתנים ({params.length})
            <div className="flex flex-wrap gap-1 mt-1">
              {ARGS.filter((a) => a.id !== ROOT).map((a) => (
                <button key={a.id} onClick={() => setParams((p) => (p.includes(a.id) ? p.filter((x) => x !== a.id) : [...p, a.id]))} title={a.title}
                  className={cx("mono h-7 px-2 rounded-md border text-[11.5px] cursor-pointer", params.includes(a.id) ? "bg-agent/10 border-agent/40 text-agent font-semibold" : "border-line text-muted hover:bg-surface-2")}>{a.id}</button>
              ))}
            </div>
          </div>
          <label className="text-[12.5px] text-muted">טווח שינוי ציון בסיס: <b className="mono text-ink">±{range.toFixed(2)}</b>
            <input type="range" min={0.05} max={0.4} step={0.05} value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-full mt-2.5" />
          </label>
          <label className="text-[12.5px] text-muted">מספר סימולציות
            <select value={n} onChange={(e) => setN(Number(e.target.value))} className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink outline-none mono">{[200, 500, 1000, 2000, 5000].map((x) => <option key={x} value={x}>{x.toLocaleString()}</option>)}</select>
          </label>
          <label className="text-[12.5px] text-muted">Seed<input type="number" value={seed} onChange={(e) => setSeed(Number(e.target.value))} className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink outline-none mono" /></label>
          <Button variant="primary" icon={loading ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} disabled={loading || params.length === 0} onClick={runIt}>הרץ ניתוח</Button>
        </div>
      </Card>

      <div className={cx("transition-opacity", loading && "opacity-50")}>
        <div className="grid grid-cols-6 gap-4 mb-5">
          <Stat label="ערך מקורי" value={fmt(res.orig)} />
          <Stat label="עוצמה מינימלית" value={fmt(res.min)} />
          <Stat label="עוצמה מקסימלית" value={fmt(res.max)} />
          <Stat label="עוצמה ממוצעת" value={fmt(res.mean)} />
          <Stat label="סטיית תקן" value={fmt(res.std, 3)} />
          <div className="card px-4 py-3.5"><div className="text-[12.5px] text-muted font-medium">מדד יציבות</div><div className="text-[20px] font-semibold mt-1.5" style={{ color: stab.c }}>{stab.l}</div><div className="text-[11.5px] text-muted">{cfg.target === ROOT ? <>היפוך נטייה ב-<b className="mono">{(crossShare * 100).toFixed(1)}%</b></> : "σ < 0.03 = יציב"}</div></div>
        </div>

        <div className="rounded-lg border border-brand/25 bg-brand/5 px-4 py-3 mb-5 text-[13.5px] leading-relaxed flex gap-2.5">
          <Activity size={17} className="text-brand shrink-0 mt-0.5" />
          <span>
            <b>פרשנות: </b>עוצמת {cfg.target === ROOT ? "הטענה המרכזית" : `הטיעון ${cfg.target}`} רגישה במיוחד לשינויים במשקל "{T(top[0]?.id ?? "P1")}"{top[1] && <> וב"{T(top[1].id)}"</>}.
            {" "}בטווח של ±{cfg.range.toFixed(2)} נעה העוצמה בין <span className="mono">{fmt(res.min)}</span> ל-<span className="mono">{fmt(res.max)}</span> (σ = <span className="mono">{fmt(res.std, 3)}</span>).
            {cfg.target === ROOT && (crossShare > 0.05 ? ` ב-${(crossShare * 100).toFixed(0)}% מהסימולציות נטיית המודל מתהפכת — המסקנה אינה יציבה ומחייבת בחינה זהירה של הפרמטרים המובילים.` : " נטיית המודל נשמרת ברוב המכריע של הסימולציות.")}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-5">
          <Card title="התפלגות העוצמה בסימולציות" sub={`${cfg.n.toLocaleString()} דגימות · seed ${cfg.seed}`}>
            <div className="h-[250px] ltr"><ResponsiveContainer>
              <BarChart data={res.hist} margin={{ left: -15, right: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10.5, fill: "var(--muted)" }} interval={2} />
                <YAxis tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <Tooltip formatter={(v: number) => [v, "סימולציות"]} />
                <Bar dataKey="count" radius={[2, 2, 0, 0]}>{res.hist.map((h, i) => <Cell key={i} fill={h.x >= 0.5 ? "#DC262699" : "#2563EB99"} />)}</Bar>
              </BarChart>
            </ResponsiveContainer></div>
          </Card>
          <Card title="תרשים Tornado — פרמטרים משפיעים" sub={`שינוי בעוצמה כשכל פרמטר זז ±${cfg.range.toFixed(2)} (השאר קבועים)`}>
            <div className="h-[250px] ltr"><ResponsiveContainer>
              <BarChart data={res.tornado.map((t) => ({ ...t, name: `${t.id} · ${T(t.id)}` }))} layout="vertical" stackOffset="sign" margin={{ left: 0, right: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => v.toFixed(2)} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis type="category" dataKey="name" orientation="right" width={200} tick={{ fontSize: 11.5, fill: "var(--ink)" }} />
                <ReferenceLine x={0} stroke="var(--faint)" />
                <Tooltip formatter={(v: number, k: string) => [fmtDelta(v, 3), k === "low" ? `ציון בסיס −${cfg.range}` : `ציון בסיס +${cfg.range}`]} />
                <Bar dataKey="low" stackId="a" fill="#94A3B8" />
                <Bar dataKey="high" stackId="a" fill="#7C3AED" />
              </BarChart>
            </ResponsiveContainer></div>
          </Card>
          <Card title="עקומות רגישות" sub="עוצמת המטרה כפונקציה של ציון הבסיס של כל פרמטר (0–1)">
            <div className="h-[250px] ltr"><ResponsiveContainer>
              <LineChart data={res.curve} margin={{ left: -15, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="v" tickFormatter={(v) => v.toFixed(1)} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <ReferenceLine y={0.5} stroke="var(--faint)" strokeDasharray="4 4" />
                <Tooltip formatter={(v: number, k: string) => [fmt(v, 3), `${k} · ${T(k)}`]} labelFormatter={(l) => `ציון בסיס ${Number(l).toFixed(2)}`} />
                <Legend formatter={(k) => `${k} · ${T(k as string)}`} wrapperStyle={{ fontSize: 11.5 }} />
                {res.curveIds.map((id, i) => <Line key={id} type="monotone" dataKey={id} stroke={COLORS[i]} strokeWidth={2} dot={false} />)}
              </LineChart>
            </ResponsiveContainer></div>
          </Card>
          <Card title="השוואת תרחישים" sub="עוצמת הטענה המרכזית בתרחישי What-If המוגדרים">
            <div className="h-[250px] ltr"><ResponsiveContainer>
              <BarChart data={scen} margin={{ left: -15, right: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: "var(--ink)" }} interval={0} angle={-18} textAnchor="end" height={55} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                <ReferenceLine y={0.5} stroke="var(--faint)" strokeDasharray="4 4" />
                <Tooltip formatter={(v: number) => fmt(v, 3)} />
                <Bar dataKey="v" radius={[3, 3, 0, 0]}>{scen.map((s, i) => <Cell key={i} fill={i === 0 ? "#0F172A" : verdictOf(s.v).color} />)}</Bar>
              </BarChart>
            </ResponsiveContainer></div>
          </Card>
        </div>
        <div className="flex items-center gap-2 mt-4"><Chip className="text-muted border-line">מחולל אקראי mulberry32 · תוצאות זהות לכל seed</Chip><Disclaimer className="flex-1" /></div>
      </div>
    </div>
  );
}
