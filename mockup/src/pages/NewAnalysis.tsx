import { useRef, useState } from "react";
import { AlertCircle, Bot, Check, FileText, FileUp, Gavel, Library, Scale, Shield, ShieldCheck, Sparkles, Swords, Upload, Zap } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Card, PageHeader, Segmented, cx } from "../components/ui";
import { CASE, DOC } from "../data/case";
import { AGENTS } from "../data/sim";

const AGENT_ICON: Record<string, React.ElementType> = { prosecution: Gavel, defense: Shield, evidence: ShieldCheck, legal: Library, critic: Swords, strategy: Sparkles };

export default function NewAnalysis() {
  const app = useApp();
  const { sampleLoaded, loadSample, userFile, setUserFile, enabledAgents, toggleAgent, analysisMode, setAnalysisMode, docMode, setDocMode } = app;
  const [drag, setDrag] = useState(false);
  const [court, setCourt] = useState("שלום");
  const [docType, setDocType] = useState("הכרעת דין");
  const fileRef = useRef<HTMLInputElement>(null);
  const loaded = sampleLoaded || !!userFile;
  const onFile = (f?: File) => { if (!f) return; setUserFile(`${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB`); loadSample(); setUserFile(`${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} MB`); app.toast("הקובץ נקלט — בהדגמה ינותח תיק הדוגמה הבדיוני", "warn"); };
  const startRun = () => { app.start(); app.go("agents"); };

  return (
    <div>
      <PageHeader title="ניתוח מסמך משפטי חדש" sub="העלאת פסק דין או הכרעת דין, הגדרת הסוכנים והפעלת ניתוח" />
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_420px] gap-5">
        <div className="space-y-5 min-w-0">
          <Card title="סוג הניתוח" sub="המערכת תומכת בשני תרחישי שימוש">
            <div className="grid grid-cols-2 gap-3">
              {([
                { v: "existing", t: "פסק דין קיים", d: "ניתוח מבנה הטיעונים של הליך שהוכרע, והשוואת תוצאת המודל להכרעת בית המשפט (אבלואציה).", I: Scale },
                { v: "new", t: "תיק חדש / פתוח", d: "חילוץ הטענות של הצדדים בהליך שטרם הוכרע, ומאזן טיעונים כסיוע בגיבוש החלטה.", I: Gavel },
              ] as const).map((o) => (
                <button key={o.v} onClick={() => setDocMode(o.v)} className={cx("text-right rounded-lg border p-3.5 transition-all cursor-pointer", docMode === o.v ? "border-brand bg-brand/5 ring-1 ring-brand" : "border-line hover:border-faint")}>
                  <div className="flex items-center gap-2 font-semibold text-[14px]"><o.I size={16} className={docMode === o.v ? "text-brand" : "text-muted"} />{o.t}{docMode === o.v && <Check size={15} className="text-brand mr-auto" />}</div>
                  <div className="text-[12.5px] text-muted mt-1 leading-relaxed">{o.d}</div>
                </button>
              ))}
            </div>
          </Card>

          <Card title="מסמך המקור">
            <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
              className={cx("rounded-xl border-2 border-dashed p-7 text-center transition-colors", drag ? "border-brand bg-brand/5" : "border-line bg-surface-2/40")} data-tour="upload">
              <div className="w-12 h-12 rounded-xl bg-surface border border-line mx-auto flex items-center justify-center text-brand"><FileUp size={22} /></div>
              <div className="text-[15px] font-semibold mt-3">גררו לכאן קובץ PDF של פסק דין</div>
              <div className="text-[12.5px] text-muted mt-1">PDF · DOCX · TXT, עד 50MB. טקסט בעברית בקידוד UTF-8.</div>
              <div className="flex items-center justify-center gap-2 mt-4">
                <Button icon={<Upload size={15} />} onClick={() => fileRef.current?.click()}>בחירת קובץ</Button>
                <Button variant="primary" icon={<Zap size={15} />} onClick={() => { loadSample(); app.toast("תיק הדוגמה נטען בהצלחה", "success"); }} data-tour="load-sample">טעינת תיק לדוגמה</Button>
              </div>
              <input ref={fileRef} type="file" accept=".pdf,.txt,.docx" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
            {userFile && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-warn/30 bg-warn/5 p-3 text-[12.5px] text-ink">
                <AlertCircle size={16} className="text-warn shrink-0 mt-0.5" />
                <span>נבחר הקובץ <b className="ltr inline-block">{userFile}</b>. זוהי גרסת הדגמה: תוכן הקובץ <b>אינו מנותח</b>, והמערכת תשתמש בתיק הבדיוני המוגדר מראש ({CASE.number}).</span>
              </div>
            )}
            {loaded && (
              <div className="grid grid-cols-4 gap-3 mt-4 fade-up">
                {[["שם הקובץ", CASE.fileName], ["גודל", CASE.fileSize], ["עמודים", String(CASE.pages)], ["סוג מסמך", CASE.type]].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-line p-2.5"><div className="text-[11px] text-muted">{k}</div><div className={cx("text-[12.5px] font-semibold mt-0.5 truncate", k !== "סוג מסמך" && "mono")} title={v}>{v}</div></div>
                ))}
              </div>
            )}
          </Card>

          <Card title="פרטי התיק">
            <div className="grid grid-cols-3 gap-3">
              <label className="text-[12.5px] text-muted">שם התיק<input disabled={!loaded} defaultValue={loaded ? CASE.title : ""} placeholder="יוזן אוטומטית" className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand disabled:bg-surface-2" /></label>
              <label className="text-[12.5px] text-muted">ערכאה<select value={court} onChange={(e) => setCourt(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink outline-none">{["שלום", "מחוזי", "עליון", "בית דין לעבודה"].map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="text-[12.5px] text-muted">סוג מסמך<select value={docType} onChange={(e) => setDocType(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-2 text-[13px] text-ink outline-none">{["הכרעת דין", "גזר דין", "פסק דין אזרחי", "פרוטוקול דיון", "סיכומי טענות"].map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
          </Card>

          <Card title="הגדרות ניתוח" sub="בחירת הסוכנים ועומק הניתוח">
            <div className="grid grid-cols-3 gap-2.5">
              {AGENTS.map((a) => {
                const I = AGENT_ICON[a.id];
                const on = enabledAgents[a.id];
                return (
                  <button key={a.id} onClick={() => toggleAgent(a.id)} className={cx("flex items-start gap-2.5 rounded-lg border p-2.5 text-right transition-colors cursor-pointer", on ? "border-line bg-surface" : "border-dashed border-line bg-surface-2/50 opacity-60")}>
                    <span className={cx("w-4 h-4 rounded mt-0.5 border flex items-center justify-center shrink-0", on ? "bg-brand border-brand text-white" : "border-faint")}>{on && <Check size={11} strokeWidth={3} />}</span>
                    <span className="min-w-0"><span className="flex items-center gap-1.5 text-[13px] font-semibold ltr justify-end"><I size={13} color={a.color} />{a.name}</span><span className="block text-[11.5px] text-muted mt-0.5">{a.role}</span></span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-line">
              <span className="text-[13px] font-medium">מצב ניתוח</span>
              <Segmented value={analysisMode} onChange={setAnalysisMode} options={[{ value: "quick", label: "ניתוח מהיר" }, { value: "full", label: "ניתוח מלא" }, { value: "deep", label: "ניתוח מעמיק" }]} />
            </div>
            <div className="text-[12px] text-muted mt-2">{{ quick: "חילוץ טיעונים בלבד, ללא לולאת ביקורת · ~1 דק'", full: "חילוץ, אימות, ביקורת וחישוב DF-QuAD · ~4 דק'", deep: "כולל סימולציות What-If וניתוח רגישות מלא · ~9 דק'" }[analysisMode]}</div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="תצוגה מקדימה של המסמך" sub={loaded ? `עמוד 1 מתוך ${CASE.pages}` : "לא נטען מסמך"}>
            {loaded ? (
              <div className="rounded-lg border border-line bg-[#FFFEFB] dark:bg-surface-2 p-5 shadow-inner h-[420px] overflow-hidden relative" style={{ fontFamily: "var(--font-he)" }}>
                <div className="text-center text-[11px] text-muted">בית משפט השלום (בדיוני)</div>
                <div className="text-center font-bold text-[14px] mt-1">{CASE.short}</div>
                <div className="text-center mono text-[11px] text-muted">{CASE.number}</div>
                <div className="text-center text-[12.5px] font-semibold mt-3 underline">הכרעת דין</div>
                {DOC.slice(0, 3).map((p) => <p key={p.id} className="text-[12px] leading-[1.8] mt-2.5 text-ink/85"><span className="mono text-muted ml-1">{p.num}.</span>{p.text}</p>)}
                <div className="absolute bottom-0 inset-x-0 h-20 bg-gradient-to-t from-[#FFFEFB] dark:from-[#1a2333] to-transparent" />
              </div>
            ) : (
              <div className="h-[420px] rounded-lg border border-dashed border-line flex flex-col items-center justify-center text-muted text-[13px]"><FileText size={28} className="mb-2 text-faint" />העלו קובץ או טענו את תיק הדוגמה</div>
            )}
          </Card>
          <Button variant="agent" size="lg" className="w-full" icon={<Bot size={18} />} disabled={!loaded} onClick={startRun} data-tour="start-analysis">התחל ניתוח באמצעות AI Agents</Button>
          {!loaded && <div className="text-[12px] text-muted text-center">יש לטעון מסמך או את תיק הדוגמה לפני הפעלת הניתוח</div>}
          <div className="text-[11.5px] text-muted text-center">מצב הדגמה: ריצת הסוכנים מדומה (≈19 שנ'); חישוב DF-QuAD מבוצע מקומית.</div>
        </div>
      </div>
    </div>
  );
}
