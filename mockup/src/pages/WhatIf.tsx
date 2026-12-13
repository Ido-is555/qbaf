import { useMemo, useState } from "react";
import { BarChart3, Eye, EyeOff, FlaskConical, Play, Plus, RotateCcw, Save, Trash2, Undo2, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApp } from "../state/AppContext";
import ArgGraph from "../components/ArgGraph";
import Verdict, { verdictOf } from "../components/Verdict";
import { Button, Card, Chip, Disclaimer, Modal, PageHeader, SimTag, cx } from "../components/ui";
import { ARGS, EDGES, ROOT, type Edge } from "../data/case";
import { ORIGINAL, PRESETS, ROOT_ORIG, hypoToArg, scenarioRoot } from "../engine/model";
import { fmt, fmtDelta } from "../engine/dfquad";

export default function WhatIf() {
  const app = useApp();
  const { scenario, setScenario, modified, undo, canUndo, resetScenario, applyPreset, activePreset, pulse, pulseKey, saved, saveScenario, deleteSaved, toast } = app;
  const [saveOpen, setSaveOpen] = useState(false);
  const [cmpOpen, setCmpOpen] = useState(false);
  const [name, setName] = useState("");
  const [addId, setAddId] = useState("");

  const root = modified[ROOT];
  const diff = root - ROOT_ORIG;
  const removed = useMemo(() => new Set(scenario.removed), [scenario.removed]);
  const modArgs = useMemo(() => [...ARGS, ...scenario.hypos.map(hypoToArg)], [scenario.hypos]);
  const modEdges: Edge[] = useMemo(() => [...EDGES, ...scenario.hypos.map((h) => ({ id: `h-${h.id}`, source: h.id, target: h.target, type: h.type }))], [scenario.hypos]);
  const changed = useMemo(() => new Set(ARGS.filter((a) => !removed.has(a.id) && Math.abs((modified[a.id] ?? 0) - ORIGINAL[a.id]) > 0.004).map((a) => a.id).concat(scenario.hypos.map((h) => h.id))), [modified, removed, scenario.hypos]);
  const sliderIds = [...new Set([...Object.keys(scenario.overrides), ...scenario.hypos.map((h) => h.id)])];
  const chart = ARGS.filter((a) => changed.has(a.id) || removed.has(a.id)).map((a) => ({ id: a.id, name: `${a.id}`, orig: +ORIGINAL[a.id].toFixed(3), mod: removed.has(a.id) ? 0 : +(modified[a.id] ?? 0).toFixed(3) }));

  const toggleRemove = (id: string) => setScenario({ ...scenario, removed: removed.has(id) ? scenario.removed.filter((x) => x !== id) : [...scenario.removed, id] });
  const setOverride = (id: string, v: number) => {
    const h = scenario.hypos.find((x) => x.id === id);
    if (h) setScenario({ ...scenario, hypos: scenario.hypos.map((x) => (x.id === id ? { ...x, base: v } : x)) });
    else setScenario({ ...scenario, overrides: { ...scenario.overrides, [id]: v } });
  };
  const dropOverride = (id: string) => {
    const o = { ...scenario.overrides }; delete o[id];
    setScenario({ ...scenario, overrides: o, hypos: scenario.hypos.filter((h) => h.id !== id) });
  };
  const quick = [
    { l: "הסר עדות ראייה", act: () => toggleRemove("P1"), on: removed.has("P1") },
    { l: "הסר מצלמות אבטחה", act: () => toggleRemove("P2"), on: removed.has("P2") },
    { l: "הסר טביעת אצבע", act: () => toggleRemove("P3"), on: removed.has("P3") },
    { l: "חזק את האליבי", act: () => setScenario({ ...scenario, overrides: { ...scenario.overrides, D1: 0.85, D8: 0.9 } }), on: scenario.overrides.D1 === 0.85 },
    { l: "הפחת אמינות העד", act: () => setScenario({ ...scenario, overrides: { ...scenario.overrides, P1: 0.45 } }), on: scenario.overrides.P1 === 0.45 },
    { l: "הוסף טיעון נגד היפותטי", act: () => { const id = `H${scenario.hypos.length + 1}`; setScenario({ ...scenario, hypos: [...scenario.hypos, { id, title: "עד היפותטי: אדם אחר נראה בזירה", target: ROOT, type: "attack", base: 0.6 }] }); }, on: scenario.hypos.length > 0 },
  ];
  const allScenarios = [
    { name: "מצב מקורי", root: ROOT_ORIG },
    ...PRESETS.map((p) => ({ name: p.name, root: scenarioRoot(p) })),
    ...saved.map((s) => ({ name: `★ ${s.name}`, root: s.root })),
  ];

  return (
    <div>
      <PageHeader title="סימולציית תרחישים — What If" sub="שינוי ראיות ומשקלות וחישוב מחדש של כל הגרף בזמן אמת (DF-QuAD מקומי)"
        badge={<SimTag kind="math" />}
        actions={<>
          <Button variant="agent" icon={<Play size={15} />} onClick={() => { pulse(); toast(`התרחיש הופעל: ${fmt(ROOT_ORIG)} ← ${fmt(root)} (${fmtDelta(diff)})`, diff < 0 ? "warn" : "success"); }}>הפעל תרחיש</Button>
          <Button icon={<Save size={15} />} onClick={() => { setName(activePreset ? PRESETS.find((p) => p.id === activePreset)!.name : `תרחיש ${saved.length + 1}`); setSaveOpen(true); }}>שמור תרחיש</Button>
          <Button icon={<BarChart3 size={15} />} onClick={() => setCmpOpen(true)}>השווה תרחישים</Button>
          <Button icon={<Undo2 size={15} />} disabled={!canUndo} onClick={undo}>בטל שינוי</Button>
          <Button icon={<RotateCcw size={15} />} onClick={resetScenario}>איפוס למצב המקורי</Button>
        </>} />

      <div className="grid grid-cols-[repeat(3,minmax(0,170px))_1fr] gap-4 mb-5" data-tour="whatif-compare">
        <div className="card px-4 py-3"><div className="text-[12px] text-muted">עוצמה מקורית</div><div className="mono text-[28px] font-semibold">{fmt(ROOT_ORIG)}</div><div className="text-[11.5px] text-muted">הגרף המקורי — ללא שינוי</div></div>
        <div className="card px-4 py-3" style={{ borderColor: changed.size || removed.size ? "#9333EA55" : undefined }}><div className="text-[12px] text-muted">עוצמה לאחר שינוי</div><div className="mono text-[28px] font-semibold text-hypo">{fmt(root)}</div><div className="text-[11.5px] text-muted">{removed.size} הוסרו · {sliderIds.length} שונו</div></div>
        <div className="card px-4 py-3"><div className="text-[12px] text-muted">הפרש</div><div className={cx("mono text-[28px] font-semibold", diff < -0.004 ? "text-attack" : diff > 0.004 ? "text-support" : "text-muted")}>{fmtDelta(diff)}</div><div className="text-[11.5px] text-muted">{Math.abs(diff) > 0.004 ? `${((diff / ROOT_ORIG) * 100).toFixed(0)}% מהמקור` : "אין שינוי"}</div></div>
        <Verdict value={root} compare={ROOT_ORIG} />
      </div>

      <div className="grid grid-cols-[330px_minmax(0,1fr)] gap-5">
        <div className="space-y-4" data-tour="whatif-controls">
          <Card title="תרחישים מוגדרים מראש" pad={false}>
            <div className="p-2 space-y-1">
              {PRESETS.map((p) => {
                const r = scenarioRoot(p);
                return (
                  <button key={p.id} onClick={() => applyPreset(p.id)} className={cx("w-full text-right rounded-lg px-2.5 py-2 flex items-center gap-2 transition-colors cursor-pointer", activePreset === p.id ? "bg-hypo/10 ring-1 ring-hypo/40" : "hover:bg-surface-2")}>
                    <FlaskConical size={14} className={activePreset === p.id ? "text-hypo" : "text-faint"} />
                    <span className="flex-1 min-w-0"><span className="block text-[13px] font-medium">{p.name}</span><span className="block text-[11.5px] text-muted truncate">{p.desc}</span></span>
                    <span className={cx("mono text-[12px] font-semibold", r < ROOT_ORIG ? "text-attack" : "text-support")}>{fmtDelta(r - ROOT_ORIG)}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card title="שינויים מהירים">
            <div className="flex flex-wrap gap-1.5">
              {quick.map((x) => (
                <button key={x.l} onClick={x.act} className={cx("h-8 px-2.5 rounded-lg border text-[12.5px] transition-colors cursor-pointer", x.on ? "border-hypo bg-hypo/10 text-hypo font-semibold" : "border-line hover:bg-surface-2")}>{x.l}</button>
              ))}
            </div>
          </Card>

          <Card title="טיעונים שנבחרו לשינוי" sub="ניתן לשנות מספר טיעונים במקביל">
            {removed.size > 0 && (
              <div className="mb-3 space-y-1">
                {[...removed].map((id) => (
                  <div key={id} className="flex items-center gap-2 rounded-md bg-surface-2 px-2.5 py-1.5 text-[12.5px]">
                    <EyeOff size={13} className="text-muted" /><span className="mono text-muted">{id}</span><span className="flex-1 truncate line-through text-muted">{ARGS.find((a) => a.id === id)?.title}</span>
                    <button onClick={() => toggleRemove(id)} className="text-brand text-[12px] flex items-center gap-1 cursor-pointer"><Eye size={12} />החזר</button>
                  </div>
                ))}
              </div>
            )}
            {sliderIds.length === 0 && removed.size === 0 && <div className="text-[12.5px] text-muted mb-3">לא נבחרו טיעונים. בחרו תרחיש, שינוי מהיר, או הוסיפו טיעון.</div>}
            <div className="space-y-3">
              {sliderIds.map((id) => {
                const a = ARGS.find((x) => x.id === id);
                const h = scenario.hypos.find((x) => x.id === id);
                const v = h ? h.base : scenario.overrides[id];
                return (
                  <div key={id}>
                    <div className="flex items-center gap-2 text-[12.5px]">
                      <span className="mono text-muted">{id}</span>
                      <span className="flex-1 truncate font-medium">{a?.title ?? h?.title}</span>
                      {h && <Chip color="#9333EA">היפותטי</Chip>}
                      <button onClick={() => dropOverride(id)} className="text-faint hover:text-attack cursor-pointer" title="הסר"><X size={13} /></button>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <input type="range" min={0} max={1} step={0.01} value={v} onChange={(e) => setOverride(id, Number(e.target.value))} className="flex-1" />
                      <span className="mono text-[13px] font-semibold w-10 text-left">{fmt(v)}</span>
                    </div>
                    {a && <div className="text-[11px] text-muted">מקור: <span className="mono">{fmt(a.base)}</span> · עוצמה מחושבת: <span className="mono">{fmt(ORIGINAL[id])}</span> ← <span className="mono text-hypo font-semibold">{removed.has(id) ? "—" : fmt(modified[id] ?? 0)}</span></div>}
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-line">
              <select value={addId} onChange={(e) => setAddId(e.target.value)} className="flex-1 h-8 rounded-md border border-line bg-surface px-2 text-[12.5px] outline-none">
                <option value="">הוסף טיעון לשינוי משקל…</option>
                {ARGS.filter((a) => a.id !== ROOT && !(a.id in scenario.overrides)).map((a) => <option key={a.id} value={a.id}>{a.id} · {a.title}</option>)}
              </select>
              <Button size="sm" icon={<Plus size={13} />} disabled={!addId} onClick={() => { setOverride(addId, ARGS.find((a) => a.id === addId)!.base); setAddId(""); }}>הוסף</Button>
            </div>
          </Card>

          {saved.length > 0 && (
            <Card title="תרחישים שמורים" sub="נשמרים מקומית בדפדפן" pad={false}>
              <div className="p-2 space-y-1">
                {saved.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 hover:bg-surface-2">
                    <button className="flex-1 text-right cursor-pointer" onClick={() => setScenario(s.sc)}><span className="block text-[13px] font-medium">{s.name}</span><span className="text-[11px] text-muted">נשמר ב-{s.at}</span></button>
                    <span className="mono text-[12px] font-semibold">{fmt(s.root)}</span>
                    <button onClick={() => deleteSaved(s.id)} className="text-faint hover:text-attack cursor-pointer"><Trash2 size={13} /></button>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4 min-w-0">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {[{ t: "גרף מקורי", s: "Original Graph — ללא שינוי", args: ARGS, edges: EDGES, st: ORIGINAL, base: undefined, rem: undefined, pulse: undefined },
              { t: "גרף לאחר שינוי", s: "Modified Graph — נגזר מהתרחיש", args: modArgs, edges: modEdges, st: modified, base: ORIGINAL, rem: removed, pulse: changed }].map((g, i) => (
              <div key={g.t} className="card overflow-hidden" style={i === 1 ? { borderColor: "#9333EA44" } : undefined}>
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-line">
                  <div><div className="text-[13.5px] font-semibold">{g.t}</div><div className="text-[11px] text-muted">{g.s}</div></div>
                  <div className="text-left"><div className="text-[10.5px] text-muted">טענה מרכזית</div><div className={cx("mono text-[16px] font-semibold", i === 1 && "text-hypo")}>{fmt(g.st[ROOT])}</div></div>
                </div>
                <div className="h-[540px]">
                  <ArgGraph args={g.args} edges={g.edges} strengths={g.st} baseline={g.base} removed={g.rem} compact pulseIds={g.pulse} pulseKey={pulseKey} interactive />
                </div>
              </div>
            ))}
          </div>

          <Card title="השפעת השינוי על הטיעונים" sub={chart.length ? `${chart.length} טיעונים הושפעו מהתרחיש` : "בחרו שינוי כדי לראות את התפשטות ההשפעה בגרף"}>
            {chart.length === 0 ? <div className="h-[180px] flex items-center justify-center text-[13px] text-faint">אין שינויים</div> : (
              <div className="h-[220px] ltr">
                <ResponsiveContainer>
                  <BarChart data={chart} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: "JetBrains Mono", fill: "var(--muted)" }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 11, fill: "var(--muted)" }} />
                    <Tooltip contentStyle={{ direction: "rtl", fontSize: 12 }} formatter={(v: number, n: string) => [v.toFixed(2), n === "orig" ? "מקורי" : "לאחר שינוי"]} labelFormatter={(l) => `${l} · ${ARGS.find((a) => a.id === l)?.title ?? ""}`} />
                    <Legend formatter={(v) => (v === "orig" ? "מקורי" : "לאחר שינוי")} wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="orig" fill="#94A3B8" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="mod" radius={[3, 3, 0, 0]}>{chart.map((c) => <Cell key={c.id} fill={c.id === ROOT ? "#0F172A" : "#9333EA"} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>
          <Disclaimer />
        </div>
      </div>

      <Modal open={saveOpen} onClose={() => setSaveOpen(false)} title="שמירת תרחיש"
        footer={<><Button variant="primary" disabled={!name.trim()} onClick={() => { saveScenario(name.trim()); setSaveOpen(false); toast("התרחיש נשמר", "success"); }}>שמור</Button><Button onClick={() => setSaveOpen(false)}>ביטול</Button></>}>
        <input value={name} onChange={(e) => setName(e.target.value)} className="w-full h-9 rounded-lg border border-line bg-surface px-3 text-[13.5px] outline-none focus:border-brand" />
        <div className="text-[12.5px] text-muted mt-2">עוצמת הטענה המרכזית בתרחיש: <b className="mono text-ink">{fmt(root)}</b> ({fmtDelta(diff)})</div>
      </Modal>
      <Modal open={cmpOpen} onClose={() => setCmpOpen(false)} title="השוואת תרחישים" width={760}>
        <div className="h-[260px] ltr mb-4">
          <ResponsiveContainer>
            <BarChart data={allScenarios} layout="vertical" margin={{ left: 10, right: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" horizontal={false} />
              <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={170} orientation="right" tick={{ fontSize: 12, fill: "var(--ink)" }} />
              <Tooltip formatter={(v: number) => v.toFixed(3)} />
              <Bar dataKey="root" radius={[0, 3, 3, 0]}>{allScenarios.map((s, i) => <Cell key={i} fill={i === 0 ? "#0F172A" : verdictOf(s.root).color} />)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <table className="w-full text-[13px]">
          <thead><tr className="text-[11.5px] text-muted border-b border-line"><th className="text-right py-2 font-medium">תרחיש</th><th className="text-right font-medium">עוצמה</th><th className="text-right font-medium">הפרש</th><th className="text-right font-medium">נטיית המודל</th></tr></thead>
          <tbody>{allScenarios.map((s, i) => (
            <tr key={i} className="border-b border-line/60"><td className="py-2">{s.name}</td><td className="mono">{fmt(s.root)}</td><td className={cx("mono", s.root < ROOT_ORIG - 0.004 ? "text-attack" : s.root > ROOT_ORIG + 0.004 ? "text-support" : "text-muted")}>{i === 0 ? "—" : fmtDelta(s.root - ROOT_ORIG)}</td><td style={{ color: verdictOf(s.root).color }}>{verdictOf(s.root).short}</td></tr>
          ))}</tbody>
        </table>
        <Disclaimer className="mt-3" />
      </Modal>
    </div>
  );
}
