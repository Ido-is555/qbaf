import { useState } from "react";
import { AlertTriangle, Check, GitBranch, Network, ShieldCheck, X, Activity, Link2 } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, PageHeader, Segmented, SimTag, Stat, VerBadge, cx } from "../components/ui";
import { DOC, EVIDENCE, type EvStatus } from "../data/case";
import { AGENTS } from "../data/sim";
import { ROOT_ORIG, scenarioRoot, EMPTY } from "../engine/model";
import { fmt, fmtDelta } from "../engine/dfquad";

const DEP_LABEL = { independent: "עצמאי", original: "מקור ראשוני", derived: "נגזר ממקור אחר" };

function DependencyViz({ active }: { active: boolean }) {
  const items = [
    { id: "E-01", t: "עדות ישירה של ע\"ת 1", x: 110 },
    { id: "E-03", t: "דו\"ח פעולה משטרתי", x: 330 },
    { id: "E-04", t: "עדות ע\"ת 2 (שמיעה)", x: 550 },
  ];
  return (
    <svg viewBox="0 0 660 260" className="w-full ltr" style={{ height: 250 }}>
      <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#D97706" /></marker>
        <marker id="arrg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#16A34A" /></marker></defs>
      <rect x="220" y="12" width="220" height="50" rx="10" fill="#D9770614" stroke="#D97706" strokeWidth="1.6" />
      <text x="330" y="33" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--ink)" fontFamily="Heebo">מקור משותף: ע"ת 1 — מר ד' לוי</text>
      <text x="330" y="51" textAnchor="middle" fontSize="11" fill="var(--muted)" fontFamily="Heebo">תצפית יחידה · עמ' 4, פס' 7</text>
      {items.map((it) => (
        <g key={it.id}>
          <path d={`M330 62 C 330 90, ${it.x} 80, ${it.x} 108`} fill="none" stroke="#D97706" strokeWidth={active ? 2.6 : 1.8} strokeDasharray="5 4" className={active ? "flow-line" : ""} markerEnd="url(#arr)" />
          <rect x={it.x - 95} y="110" width="190" height="46" rx="8" fill="var(--surface)" stroke="var(--line)" strokeWidth="1.4" />
          <text x={it.x} y="130" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--ink)" fontFamily="JetBrains Mono">{it.id}</text>
          <text x={it.x} y="147" textAnchor="middle" fontSize="12" fill="var(--ink)" fontFamily="Heebo">{it.t}</text>
          <path d={`M${it.x} 156 C ${it.x} 185, 330 180, 330 206`} fill="none" stroke="#16A34A" strokeWidth={active ? 2.6 : 1.8} markerEnd="url(#arrg)" className={active ? "flow-line" : ""} />
        </g>
      ))}
      <rect x="215" y="208" width="230" height="44" rx="8" fill="var(--surface)" stroke="#DC2626" strokeWidth="1.6" />
      <text x="330" y="227" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--ink)" fontFamily="Heebo">P1 · זיהוי הנאשם</text>
      <text x="330" y="244" textAnchor="middle" fontSize="11" fill="#DC2626" fontFamily="Heebo">נספר כ-3 תמיכות — בפועל מקור אחד</text>
    </svg>
  );
}

export default function Evidence() {
  const { evDecision, setEvDecision, depStatus, setDepStatus, select, go, toast } = useApp();
  const [f, setF] = useState<"all" | EvStatus>("all");
  const [showLinks, setShowLinks] = useState(false);
  const [impact, setImpact] = useState(false);
  const cnt = (s: EvStatus) => EVIDENCE.filter((e) => e.status === s).length;
  const pending = EVIDENCE.filter((e) => (e.status === "contradiction" || e.dependency === "derived") && !evDecision[e.id]).length;
  const once = scenarioRoot({ ...EMPTY, removed: ["P4", "P8"] });
  const rows = EVIDENCE.filter((e) => f === "all" || e.status === f);
  const ref = (pid: string) => { const p = DOC.find((d) => d.id === pid)!; return `עמ' ${p.page}, פס' ${p.num}`; };

  return (
    <div>
      <PageHeader title="אימות ראיות ומקורות" sub="בדיקת ביסוס הראיות במסמך, זיהוי סתירות ותלויות בין מקורות מידע" badge={<SimTag kind="ai" />} />
      <div className="grid grid-cols-5 gap-4 mb-5">
        <Stat label="ראיות עם ביסוס במסמך" value={cnt("verified")} icon={<ShieldCheck size={15} />} accent="#059669" sub={`מתוך ${EVIDENCE.length} פריטים`} />
        <Stat label="ראיות עם ביסוס חלקי" value={cnt("partial")} icon={<Activity size={15} />} accent="#D97706" />
        <Stat label="סתירות אפשריות" value={cnt("contradiction")} icon={<AlertTriangle size={15} />} accent="#DC2626" />
        <Stat label="מקורות מידע תלויים" value={3} icon={<GitBranch size={15} />} accent="#D97706" sub="מבוססים על ע&quot;ת 1" />
        <Stat label="ממתין לבדיקה אנושית" value={pending} icon={<Check size={15} />} accent="#2563EB" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_440px] gap-5">
        <Card pad={false} title="טבלת ראיות" action={<Segmented size="sm" value={f} onChange={setF} options={[{ value: "all", label: "הכל" }, { value: "verified", label: "ביסוס" }, { value: "partial", label: "חלקי" }, { value: "contradiction", label: "סתירה" }, { value: "missing", label: "חסר" }]} />}>
          <table className="w-full text-[12.5px]">
            <thead><tr className="text-[11.5px] text-muted border-b border-line">
              {["מזהה", "תיאור הראיה", "מקור", "טיעון קשור", "סטטוס אימות", "תלות", "סוכן בודק", "פעולות"].map((h) => <th key={h} className="text-right font-medium px-3 py-2.5">{h}</th>)}
            </tr></thead>
            <tbody>
              {rows.map((e) => {
                const ag = AGENTS.find((a) => a.id === e.agent)!;
                const d = evDecision[e.id];
                const hl = showLinks && e.source === "S1" && e.dependency !== "independent";
                return (
                  <tr key={e.id} className={cx("border-b border-line/60 last:border-0 transition-colors", hl ? "bg-warn/8" : "hover:bg-surface-2/60")} data-tour={e.id === "E-02" ? "contradiction-row" : undefined}>
                    <td className="px-3 py-2.5 mono font-semibold">{e.id}</td>
                    <td className="px-3"><div className="font-medium text-[13px]">{e.title}</div><div className="text-muted text-[11.5px]">{e.desc}</div>{e.note && <div className="text-[11px] text-warn mt-0.5">{e.note}</div>}</td>
                    <td className="px-3 text-muted whitespace-nowrap">{ref(e.paraId)}</td>
                    <td className="px-3"><button onClick={() => { select(e.argId); go("map"); }} className="mono text-brand hover:underline cursor-pointer">{e.argId}</button></td>
                    <td className="px-3"><VerBadge v={e.status} /></td>
                    <td className="px-3">{e.dependency === "independent" ? <span className="text-muted">עצמאי</span> : <Chip color="#D97706"><Link2 size={11} />{DEP_LABEL[e.dependency]}</Chip>}</td>
                    <td className="px-3 ltr text-right text-[11.5px]" style={{ color: ag.color }}>{ag.name}</td>
                    <td className="px-3">
                      {d ? <Chip color={d === "approved" ? "#059669" : "#64748B"}>{d === "approved" ? "אושר" : "נדחה"}</Chip> : (
                        <div className="flex gap-1">
                          <button title="אשר" onClick={() => { setEvDecision(e.id, "approved"); toast(`${e.id} אושר`, "success"); }} className="w-7 h-7 rounded-md border border-line hover:bg-verified/10 hover:text-verified flex items-center justify-center cursor-pointer"><Check size={13} /></button>
                          <button title="דחה" onClick={() => { setEvDecision(e.id, "rejected"); toast(`${e.id} נדחה`, "info"); }} className="w-7 h-7 rounded-md border border-line hover:bg-attack/10 hover:text-attack flex items-center justify-center cursor-pointer"><X size={13} /></button>
                          <button title="הצג בגרף" onClick={() => { select(e.argId); go("map"); }} className="w-7 h-7 rounded-md border border-line hover:bg-surface-2 flex items-center justify-center cursor-pointer"><Network size={13} /></button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>

        <div className="space-y-4">
          <Card title="תלות בין ראיות" sub="זוהתה על ידי Evidence Agent לאחר בקשת Critic Agent" data-tour="dependency">
            <DependencyViz active={showLinks} />
            <div className="rounded-lg border border-warn/35 bg-warn/5 p-3 text-[13px] flex gap-2 mt-1">
              <AlertTriangle size={16} className="text-warn shrink-0 mt-0.5" />
              <span>זוהו מספר פריטי מידע המבוססים על מקור משותף. קיימת אפשרות לספירה כפולה של תמיכה בטיעון.</span>
            </div>
            {impact && (
              <div className="rounded-lg border border-line bg-surface-2/60 p-3 mt-3 fade-up text-[12.5px]">
                <div className="font-semibold mb-1.5">בדיקת השפעה (DF-QuAD מקומי)</div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div><div className="text-muted text-[11px]">כמו במודל</div><div className="mono text-[17px] font-semibold">{fmt(ROOT_ORIG)}</div></div>
                  <div><div className="text-muted text-[11px]">מקור נספר פעם אחת</div><div className="mono text-[17px] font-semibold">{fmt(once)}</div></div>
                  <div><div className="text-muted text-[11px]">הפרש</div><div className="mono text-[17px] font-semibold text-attack">{fmtDelta(once - ROOT_ORIG)}</div></div>
                </div>
                <div className="text-muted text-[11.5px] mt-2">חושב ע"י הסרת P4 ו-P8 — שתי התמיכות הנגזרות מע"ת 1.</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <Button size="sm" icon={<Link2 size={13} />} onClick={() => setShowLinks((s) => !s)}>{showLinks ? "הסתר קשרים" : "הצג קשרים"}</Button>
              <Button size="sm" icon={<Activity size={13} />} onClick={() => setImpact(true)}>בדוק השפעה</Button>
              <Button size="sm" variant={depStatus === "confirmed" ? "subtle" : "primary"} disabled={depStatus !== "pending"} icon={<Check size={13} />} onClick={() => { setDepStatus("confirmed"); toast("התלות אושרה — תסומן בדו\"ח", "success"); }}>{depStatus === "confirmed" ? "התלות אושרה" : "אשר תלות"}</Button>
              <Button size="sm" variant="danger" disabled={depStatus !== "pending"} icon={<X size={13} />} onClick={() => { setDepStatus("rejected"); toast("זיהוי התלות נדחה", "info"); }}>{depStatus === "rejected" ? "הזיהוי נדחה" : "דחה זיהוי"}</Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
