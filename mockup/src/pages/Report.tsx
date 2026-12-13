import { useMemo } from "react";
import { ArrowRight, Download, FileDown, Printer } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Chip, SimTag, VerBadge, cx } from "../components/ui";
import { MiniGraph } from "../components/ArgGraph";
import { verdictOf } from "../components/Verdict";
import { ARGS, CASE, DOC, EDGES, EVIDENCE } from "../data/case";
import { CONTRIB, CRITICAL, ORIGINAL, PRESETS, ROOT_ORIG, scenarioRoot, sensitivity } from "../engine/model";
import { answer, QUESTIONS, src } from "../data/strategy";
import { fmt, fmtDelta } from "../engine/dfquad";
import { ACTUAL_RULING, KB } from "../data/knowledge";

function H({ n, children }: { n: number; children: React.ReactNode }) {
  return <h2 className="text-[16px] font-bold mt-7 mb-2.5 pb-1.5 border-b border-line flex items-center gap-2" style={{ fontFamily: "var(--font-he)" }}><span className="mono text-[12px] text-muted">{String(n).padStart(2, "0")}</span>{children}</h2>;
}

export default function Report() {
  const { go, depStatus, approved, evDecision, saved, reportItems, docMode, args, toast } = useApp();
  const v = verdictOf(ROOT_ORIG);
  const sup = EDGES.filter((e) => e.type === "support").length;
  const sens = useMemo(() => sensitivity({ target: "C0", params: ["P1", "D1", "P6", "D9", "P2", "P3", "D8"], range: 0.2, n: 1000, seed: 42 }), []);
  const noEye = scenarioRoot(PRESETS[0]);
  const allFindings = QUESTIONS.flatMap((q) => answer(q.id).findings);
  const added = allFindings.filter((f) => reportItems.includes(f.id));
  const reviewArgs = ARGS.filter((a) => a.review && !approved[a.id]);
  const evCount = (s: string) => EVIDENCE.filter((e) => e.status === s).length;
  const today = new Date().toLocaleDateString("he-IL");

  const exportJson = () => {
    const data = { case: CASE, generated: new Date().toISOString(), semantics: "DF-QuAD", rootStrength: ROOT_ORIG, arguments: args.map((a) => ({ ...a, strength: ORIGINAL[a.id], contribution: CONTRIB[a.id] ?? null })), edges: EDGES, evidence: EVIDENCE, legalSources: KB, scenarios: [...PRESETS.map((p) => ({ name: p.name, root: scenarioRoot(p) })), ...saved.map((s) => ({ name: s.name, root: s.root }))] };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `${CASE.number}_qbaf.json`; a.click(); URL.revokeObjectURL(url);
    toast("קובץ הנתונים יוצא (JSON)", "success");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4 no-print">
        <div><h1 className="text-[24px] font-bold" style={{ fontFamily: "var(--font-he)" }}>דו"ח ניתוח טיעונים משפטיים</h1><p className="text-[14px] text-muted">דו"ח מסכם לתיק {CASE.number} · נוצר אוטומטית מהמודל המשותף</p></div>
        <div className="flex gap-2">
          <Button icon={<Printer size={15} />} onClick={() => window.print()}>הדפס דו"ח</Button>
          <Button icon={<FileDown size={15} />} onClick={() => { toast("בחלון ההדפסה בחרו 'שמירה כ-PDF'", "info"); setTimeout(() => window.print(), 400); }}>שמור כ-PDF</Button>
          <Button icon={<Download size={15} />} onClick={exportJson}>ייצא נתונים</Button>
          <Button variant="primary" icon={<ArrowRight size={15} />} onClick={() => go("map")}>חזור למפת הטיעונים</Button>
        </div>
      </div>

      <article className="print-area card max-w-[980px] mx-auto px-12 py-10 text-[13.5px] leading-relaxed" data-tour="report">
        <header className="flex items-start justify-between border-b-2 border-navy dark:border-line pb-4">
          <div>
            <div className="text-[11.5px] text-muted ltr text-right">ArguLens AI · Legal Argument Intelligence</div>
            <div className="text-[22px] font-bold mt-1" style={{ fontFamily: "var(--font-he)" }}>{CASE.title}</div>
            <div className="text-muted mt-0.5">{CASE.type} · {CASE.court} · {CASE.offense}</div>
          </div>
          <div className="text-left text-[12px] text-muted space-y-0.5">
            <div className="mono">{CASE.number}</div><div>הופק: {today}</div><Chip color="#D97706">מצב הדגמה — תיק בדיוני</Chip>
          </div>
        </header>

        <H n={1}>פרטי התיק</H>
        <div className="grid grid-cols-4 gap-3">
          {[["מספר תיק", CASE.number], ["אורך המסמך", `${CASE.pages} עמ' · ${CASE.paragraphs} פס'`], ["מועד האירוע", CASE.eventDate], ["סוג ניתוח", docMode === "existing" ? "פסק דין קיים" : "תיק חדש"]].map(([k, x]) => (
            <div key={k} className="rounded-lg bg-surface-2 p-2.5"><div className="text-[11px] text-muted">{k}</div><div className="font-semibold mt-0.5">{x}</div></div>
          ))}
        </div>

        <H n={2}>תקציר מנהלים</H>
        <div className="grid grid-cols-[1fr_260px] gap-5">
          <p>
            המערכת חילצה <b>{ARGS.length}</b> טיעונים ו-<b>{EDGES.length}</b> קשרים ({sup} תמיכה, {EDGES.length - sup} תקיפה) מתוך הכרעת הדין, ובנתה מהם מודל QBAF.
            לפי סמנטיקת DF-QuAD, עוצמת הטענה המרכזית — "הנאשם ביצע את העבירה המיוחסת לו" — היא <b className="mono">{fmt(ROOT_ORIG)}</b>, ו<b style={{ color: v.color }}>{v.label}</b>.
            {" "}המבנה תלוי במידה רבה בעדות ראייה יחידה: הסרתה מורידה את העוצמה ל-<b className="mono">{fmt(noEye)}</b> ({fmtDelta(noEye - ROOT_ORIG)}) ומהפכת את נטיית המודל.
            {" "}נמצאו שתי סתירות אפשריות ותלות של שלושה פריטי ראיה במקור משותף.
            {docMode === "existing" && <> בהשוואה להכרעה בפועל ({ACTUAL_RULING.label}) — המודל <b>{(ROOT_ORIG > 0.5) === (ACTUAL_RULING.side === "prosecution") ? "תואם" : "אינו תואם"}</b>.</>}
          </p>
          <div className="rounded-lg border border-line p-2"><MiniGraph args={ARGS} edges={EDGES} strengths={ORIGINAL} height={170} /><div className="text-center text-[11px] text-muted">תצוגה מוקטנת של מפת הטיעונים</div></div>
        </div>
        <div className="grid grid-cols-4 gap-3 mt-3">
          {[["טיעונים שחולצו", ARGS.length], ["קשרי תמיכה", sup], ["קשרי תקיפה", EDGES.length - sup], ["עוצמת טענה מרכזית", fmt(ROOT_ORIG)]].map(([k, x]) => (
            <div key={k} className="rounded-lg border border-line p-2.5 text-center"><div className="mono text-[20px] font-semibold">{x}</div><div className="text-[11.5px] text-muted">{k}</div></div>
          ))}
        </div>

        <H n={3}>סיכום אימות ראיות</H>
        <div className="flex gap-2 flex-wrap mb-2">
          <span className="flex items-center gap-1.5"><VerBadge v="verified" /><b className="mono">{evCount("verified")}</b></span>
          <span className="flex items-center gap-1.5"><VerBadge v="partial" /><b className="mono">{evCount("partial")}</b></span>
          <span className="flex items-center gap-1.5"><VerBadge v="contradiction" /><b className="mono">{evCount("contradiction")}</b></span>
          <span className="flex items-center gap-1.5"><VerBadge v="missing" /><b className="mono">{evCount("missing")}</b></span>
          <span className="text-muted text-[12.5px] mr-2">החלטות אנושיות: {Object.keys(evDecision).length} מתוך {EVIDENCE.length}</span>
        </div>

        <H n={4}>טיעונים קריטיים</H>
        <table className="w-full text-[12.5px]">
          <thead><tr className="text-muted border-b border-line"><th className="text-right py-1.5 font-medium">מזהה</th><th className="text-right font-medium">טיעון</th><th className="text-right font-medium">צד</th><th className="text-right font-medium">עוצמה</th><th className="text-right font-medium">השפעה על המסקנה</th><th className="text-right font-medium">מקור</th></tr></thead>
          <tbody>{CRITICAL.map((id) => { const a = ARGS.find((x) => x.id === id)!; return (
            <tr key={id} className="border-b border-line/60"><td className="py-1.5 mono">{id}</td><td className="font-medium">{a.title}</td><td>{a.side === "prosecution" ? "תביעה" : "הגנה"}</td><td className="mono">{fmt(ORIGINAL[id])}</td><td className={cx("mono font-semibold", CONTRIB[id] > 0 ? "text-support" : "text-attack")}>{fmtDelta(CONTRIB[id])}</td><td className="text-muted">{src(id)}</td></tr>
          ); })}</tbody>
        </table>

        <H n={5}>סתירות אפשריות</H>
        <ul className="list-disc pr-5 space-y-1">
          <li><b>סתירה בתיאור הלבוש</b> — ע"ת 1 תיאר מעיל כהה בהודעה הראשונה וחולצה בהירה בבית המשפט ({src("D4")}).</li>
          <li><b>אי התאמה בחותמות זמן</b> — שעון המצלמות מקדים ב-12 דקות את רישומי האזעקה ({src("D2")}).</li>
        </ul>

        <H n={6}>ממצאי תלות בין ראיות</H>
        <p>שלושה פריטי מידע (E-01, E-03, E-04) מבוססים על תצפית אחת של ע"ת 1. ספירת המקור פעם אחת בלבד משנה את עוצמת הטענה המרכזית ב-<b className="mono">{fmtDelta(scenarioRoot({ removed: ["P4", "P8"], overrides: {}, hypos: [] }) - ROOT_ORIG)}</b>.
          {" "}סטטוס: <b>{{ pending: "ממתין להחלטה אנושית", confirmed: "התלות אושרה על ידי המשתמש", rejected: "זיהוי התלות נדחה על ידי המשתמש" }[depStatus]}</b>.</p>

        <H n={7}>השוואת תרחישים</H>
        <table className="w-full text-[12.5px]">
          <thead><tr className="text-muted border-b border-line"><th className="text-right py-1.5 font-medium">תרחיש</th><th className="text-right font-medium">עוצמה</th><th className="text-right font-medium">הפרש</th><th className="text-right font-medium">נטיית המודל</th></tr></thead>
          <tbody>
            {[...PRESETS.map((p) => ({ n: p.name, r: scenarioRoot(p) })), ...saved.map((s) => ({ n: `${s.name} (שמור)`, r: s.root }))].map((s) => (
              <tr key={s.n} className="border-b border-line/60"><td className="py-1.5">{s.n}</td><td className="mono">{fmt(s.r)}</td><td className={cx("mono", s.r < ROOT_ORIG ? "text-attack" : "text-support")}>{fmtDelta(s.r - ROOT_ORIG)}</td><td style={{ color: verdictOf(s.r).color }}>{verdictOf(s.r).short}</td></tr>
            ))}
          </tbody>
        </table>

        <H n={8}>ניתוח רגישות</H>
        <p>ב-1,000 סימולציות (seed 42, ±0.20 לשבעה פרמטרים) נעה עוצמת הטענה המרכזית בין <b className="mono">{fmt(sens.min)}</b> ל-<b className="mono">{fmt(sens.max)}</b>, ממוצע <b className="mono">{fmt(sens.mean)}</b>, סטיית תקן <b className="mono">{fmt(sens.std, 3)}</b>.
          {" "}הפרמטרים המשפיעים ביותר: {sens.tornado.slice(0, 3).map((t) => `${t.id} (${ARGS.find((a) => a.id === t.id)!.title})`).join(", ")}.</p>

        {added.length > 0 && (<>
          <H n={9}>ממצאי Strategy Agent שנוספו לדו"ח</H>
          <div className="space-y-2">{added.map((f) => <div key={f.id} className="rounded-lg border border-line p-3"><div className="font-semibold">{f.title} <span className={cx("mono text-[12px]", f.impact < 0 ? "text-attack" : "text-support")}>{fmtDelta(f.impact)}</span></div><div className="text-muted text-[12.5px] mt-0.5">{f.body}</div></div>)}</div>
        </>)}

        <H n={added.length ? 10 : 9}>המלצות לבדיקה אנושית</H>
        <ul className="list-disc pr-5 space-y-1">
          {reviewArgs.map((a) => <li key={a.id}><b className="mono">{a.id}</b> {a.title} — {DOC.find((p) => p.id === a.paraId) ? src(a.id) : ""}</li>)}
          {reviewArgs.length === 0 && <li>כל הטיעונים שסומנו אושרו על ידי המשתמש.</li>}
          <li>לאמת את כיול שעוני מערכות התיעוד לפני מתן משקל לתיעוד המצלמות.</li>
        </ul>

        <H n={added.length ? 11 : 10}>מגבלות הניתוח</H>
        <div className="rounded-lg border border-warn/30 bg-warn/5 p-4 space-y-1.5 text-[13px]">
          <p>המערכת היא כלי תומך-ניתוח ואינה מחליפה שיקול דעת משפטי או שיפוטי. כל הממצאים מחייבים אימות אנושי.</p>
          <p>הציון מייצג את עוצמת הטיעון במודל המתמטי ואינו מייצג הסתברות להרשעה או לזיכוי.</p>
          <p>ציוני הבסיס וקשרי התמיכה/התקיפה נקבעו על ידי סוכני AI ועשויים לכלול שגיאות חילוץ; שינוי בהם משנה את התוצאה (ראו ניתוח רגישות).</p>
          <p>בגרסת ההדגמה ממצאי הסוכנים מדומים; חישובי DF-QuAD, ההשפעות, התרחישים וניתוח הרגישות מחושבים מקומית ובאופן דטרמיניסטי.</p>
        </div>
        <footer className="mt-8 pt-3 border-t border-line flex items-center justify-between text-[11px] text-muted"><span>ArguLens AI · דו"ח הדגמה · {CASE.number}</span><SimTag kind="math" /></footer>
      </article>
    </div>
  );
}
