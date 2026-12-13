import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Presentation, RotateCcw, X } from "lucide-react";
import { useApp } from "../state/AppContext";
import type { Route } from "../data/features";
import { Button } from "./ui";

type AppT = ReturnType<typeof useApp>;
interface Step { route: Route; target: string; title: string; body: string; enter?: (a: AppT) => void }

const STEPS: Step[] = [
  { route: "new", target: "[data-tour=upload]", title: "1 · קליטת המסמך המשפטי", body: "המערכת קולטת הכרעת דין בעברית (48 עמודים). בהדגמה נטען תיק בדיוני — מדינת ישראל נ' א' כהן — שעניינו גניבה נטענת מחנות. ניתן לנתח פסק דין קיים (ולהשוות להכרעה) או תיק חדש.", enter: (a) => a.loadSample() },
  { route: "agents", target: "[data-tour=workflow]", title: "2 · סוכני AI במקביל", body: "ארבעה סוכנים מתמחים מתחילים לעבוד במקביל: תביעה, הגנה, ראיות וידע משפטי. כל אחד מתקדם בקצב שלו ומדווח על ממצאים בזמן אמת.", enter: (a) => { if (a.status !== "running") a.start(); } },
  { route: "agents", target: "[data-tour=feed]", title: "2b · לולאת ביקורת", body: "לאחר איחוד הטיעונים לגרף משותף, Critic Agent בודק עקביות — ושולח בקשת אימות נוספת ל-Evidence Agent כשהוא חושד בספירה כפולה של מקור. לחצו 'הבא' בכל שלב; הניתוח ממשיך ברקע." },
  { route: "map", target: "[data-tour=graph]", title: "3 · גרף QBAF", body: "התוצר: גרף טיעונים מכוון. חיצים ירוקים = תמיכה, אדומים מקווקווים = תקיפה. כל צומת מציג עוצמה מחושבת לפי DF-QuAD — חישוב מתמטי מקומי ושקוף.", enter: (a) => { if (a.status !== "done") a.skip(); a.select(null); } },
  { route: "map", target: "[data-tour=doc-panel]", title: "4 · קישור למקור", body: "בחירת הטיעון הקריטי \"עד הראייה זיהה את הנאשם\" מדגישה אוטומטית את הקטע המקורי בהכרעת הדין (עמ' 4, פס' 7). לחיצה על קטע מודגש בוחרת את הטיעון בגרף.", enter: (a) => a.select("P1") },
  { route: "evidence", target: "[data-tour=dependency]", title: "5 · סתירה ותלות בראיות", body: "Evidence Agent זיהה שדו\"ח המשטרה ועדות ע\"ת 2 נשענים על אותו עד — חשש לספירה כפולה — וכן סתירה בתיאור הלבוש בין גרסאות העד." },
  { route: "strategy", target: "[data-tour=strategy-findings]", title: "6 · Strategy Agent", body: "הסוכן האסטרטגי מפעיל כלים — קריאת הגרף, סימולציות DF-QuAD ודירוג השפעה — ומזהה את הטיעונים הקריטיים. ההשפעה המספרית מחושבת מקומית.", enter: (a) => { if (!a.thread.some((m) => m.qid === "critical")) a.ask("critical"); } },
  { route: "whatif", target: "[data-tour=whatif-controls]", title: "7 · סימולטור What-If", body: "כאן בוחנים תרחישים חלופיים: הסרת ראיות, שינוי משקלות או הוספת טיעון היפותטי. הגרף המקורי לעולם אינו משתנה.", enter: (a) => a.resetScenario() },
  { route: "whatif", target: "[data-tour=whatif-compare]", title: "8 · הסרת עדות הראייה", body: "מסירים את עדות הראייה. המנוע מחשב מחדש את כל הגרף ומפיץ את השינוי עד הטענה המרכזית — הצמתים המושפעים מודגשים בסגול.", enter: (a) => a.applyPreset("no-eyewitness") },
  { route: "whatif", target: "[data-tour=whatif-compare]", title: "9 · תוצאות החישוב מחדש", body: "עוצמת הטענה המרכזית יורדת מתחת ל-0.50 ונטיית המודל מתהפכת. חשוב: הציון מייצג עוצמת טיעון במודל — לא הסתברות להרשעה." },
  { route: "report", target: "[data-tour=report]", title: "10 · הדו\"ח המסכם", body: "כל הממצאים — טיעונים קריטיים, סתירות, תלויות, תרחישים ורגישות — מרוכזים בדו\"ח אחד הניתן להדפסה ולייצוא, כולל פרק מגבלות ובדיקה אנושית." },
];

export default function Tour() {
  const app = useApp();
  const { tourActive, tourStep, setTourStep, endTour, go } = app;
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = STEPS[tourStep];

  useEffect(() => {
    if (!tourActive) return;
    go(step.route);
    const t = setTimeout(() => step.enter?.(app), 150);
    return () => clearTimeout(t);
  }, [tourActive, tourStep]); // eslint-disable-line

  useEffect(() => {
    if (!tourActive) return;
    const upd = () => { const el = document.querySelector(step.target); setRect(el ? el.getBoundingClientRect() : null); };
    upd();
    const h = setInterval(upd, 250);
    return () => clearInterval(h);
  }, [tourActive, tourStep, step.target]);

  useEffect(() => {
    if (!tourActive) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setTourStep(Math.min(STEPS.length - 1, tourStep + 1));
      if (e.key === "ArrowRight") setTourStep(Math.max(0, tourStep - 1));
      if (e.key === "Escape") endTour();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [tourActive, tourStep, setTourStep, endTour]);

  if (!tourActive) return null;
  const last = tourStep === STEPS.length - 1;
  return (
    <>
      {rect && <div className="tour-ring no-print" style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }} />}
      <div className="fixed bottom-6 left-6 z-[75] w-[430px] card shadow-2xl fade-up no-print" key={tourStep} style={{ borderColor: "#2563EB55" }}>
        <div className="flex items-center gap-2 px-4 pt-3">
          <Presentation size={15} className="text-brand" />
          <span className="text-[11.5px] font-semibold text-brand">מצב הצגה למרצה</span>
          <span className="flex-1" />
          <span className="mono text-[11.5px] text-muted">{tourStep + 1} / {STEPS.length}</span>
          <button onClick={endTour} className="text-muted hover:text-ink cursor-pointer" title="סיום"><X size={16} /></button>
        </div>
        <div className="px-4 pt-2 pb-3">
          <div className="text-[16px] font-bold" style={{ fontFamily: "var(--font-he)" }}>{step.title}</div>
          <p className="text-[13.5px] text-ink/85 mt-1.5 leading-relaxed">{step.body}</p>
        </div>
        <div className="flex gap-1 px-4">{STEPS.map((_, i) => <button key={i} onClick={() => setTourStep(i)} className="flex-1 h-1 rounded-full cursor-pointer" style={{ background: i <= tourStep ? "#2563EB" : "var(--line)" }} />)}</div>
        <div className="flex items-center gap-2 p-3">
          <Button variant="primary" onClick={() => (last ? endTour() : setTourStep(tourStep + 1))}>{last ? "סיום הדגמה" : "הבא"}{!last && <ChevronLeft size={15} />}</Button>
          <Button disabled={tourStep === 0} onClick={() => setTourStep(tourStep - 1)}><ChevronRight size={15} />הקודם</Button>
          <span className="flex-1" />
          <Button variant="ghost" icon={<RotateCcw size={14} />} onClick={() => { app.resetDemo(); setTourStep(0); }}>התחל מחדש</Button>
          {!last && <Button variant="ghost" onClick={endTour}>סיום הדגמה</Button>}
        </div>
      </div>
    </>
  );
}
