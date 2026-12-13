import { Download, Moon, RotateCcw, Sun } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, PageHeader, Segmented, Toggle, cx } from "../components/ui";
import { FEATURES, ROUTE_LABEL, type Route } from "../data/features";

export function exportFeedback(feedback: Record<string, { priority?: string; note?: string }>) {
  const P: Record<string, string> = { must: "חובה", nice: "רצוי", no: "לא נדרש" };
  let md = "# משוב מנחה — דירוג דרישות מתוך ה-Mock UI\n\n";
  (Object.keys(FEATURES) as Route[]).forEach((r) => {
    const rows = FEATURES[r].filter((f) => feedback[f.id]?.priority || feedback[f.id]?.note);
    if (!rows.length) return;
    md += `## ${ROUTE_LABEL[r]}\n\n| יכולת | עדיפות | הערה |\n|---|---|---|\n`;
    rows.forEach((f) => (md += `| ${f.label} | ${P[feedback[f.id]?.priority ?? ""] ?? "—"} | ${feedback[f.id]?.note ?? ""} |\n`));
    md += "\n";
  });
  const url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = "supervisor_requirements_feedback.md"; a.click(); URL.revokeObjectURL(url);
}

export default function Settings() {
  const { dark, toggleDark, speed, setSpeed, analysisMode, setAnalysisMode, resetDemo, toast, feedback, docMode, setDocMode } = useApp();
  const Row = ({ t, d, c }: { t: string; d: string; c: React.ReactNode }) => (
    <div className="flex items-center justify-between py-3.5 border-b border-line/70 last:border-0"><div><div className="text-[13.5px] font-medium">{t}</div><div className="text-[12px] text-muted">{d}</div></div>{c}</div>
  );
  return (
    <div className="max-w-[900px]">
      <PageHeader title="הגדרות" sub="העדפות תצוגה, מנוע החישוב ומצב ההדגמה" />
      <div className="space-y-5">
        <Card title="תצוגה">
          <Row t="ערכת נושא" d="מצב בהיר מומלץ להקרנה בכיתה" c={<Button icon={dark ? <Sun size={15} /> : <Moon size={15} />} onClick={toggleDark}>{dark ? "מעבר למצב בהיר" : "מעבר למצב כהה"}</Button>} />
          <Row t="שפת ממשק" d="עברית (RTL). מונחים טכניים נשמרים באנגלית" c={<Chip className="text-muted border-line">עברית</Chip>} />
        </Card>
        <Card title="ניתוח">
          <Row t="סוג ניתוח ברירת מחדל" d="פסק דין קיים (כולל השוואה להכרעה) או תיק חדש" c={<Segmented value={docMode} onChange={setDocMode} options={[{ value: "existing", label: "פסק דין קיים" }, { value: "new", label: "תיק חדש" }]} />} />
          <Row t="מצב ניתוח" d="עומק הניתוח והרצת הסוכנים" c={<Segmented value={analysisMode} onChange={setAnalysisMode} options={[{ value: "quick", label: "מהיר" }, { value: "full", label: "מלא" }, { value: "deep", label: "מעמיק" }]} />} />
          <Row t="מהירות הרצת הדגמה" d="קיצור זמן הסימולציה במרכז הסוכנים" c={<Segmented value={String(speed)} onChange={(v) => setSpeed(Number(v))} options={[{ value: "1", label: "×1" }, { value: "1.5", label: "×1.5" }, { value: "2", label: "×2" }]} />} />
        </Card>
        <Card title="מנוע QBAF">
          <div className="text-[12.5px] text-muted mb-2">סמנטיקה הדרגתית לחישוב עוצמת הטיעונים</div>
          <div className="grid grid-cols-3 gap-2">
            {[{ n: "DF-QuAD", d: "Rago et al., 2016 · פעיל", on: true }, { n: "QuAD", d: "Baroni et al., 2015 · בתכנון", on: false }, { n: "Euler-based", d: "Amgoud & Ben-Naim · בתכנון", on: false }].map((s) => (
              <div key={s.n} className={cx("rounded-lg border p-3", s.on ? "border-brand bg-brand/5" : "border-dashed border-line opacity-60")}>
                <div className="font-semibold ltr text-right">{s.n}</div><div className="text-[11.5px] text-muted">{s.d}</div>
              </div>
            ))}
          </div>
          <Row t="ציון בסיס ברירת מחדל (τ)" d="בהתאם ל-POC: 0.5 לכל טיעון שלא הוערך על ידי הסוכנים" c={<span className="mono font-semibold">0.50</span>} />
          <Row t="טיפול במעגלים" d="גרף אציקלי: חישוב מדויק בסדר טופולוגי; מעגלים: איטרציה עד התכנסות" c={<Toggle on onChange={() => toast("ההגדרה קבועה בגרסת ההדגמה", "info")} />} />
        </Card>
        <Card title="משוב מנחה ונתוני הדגמה">
          <Row t="ייצוא משוב המנחה" d={`${Object.values(feedback).filter((f) => f.priority).length} יכולות דורגו — קובץ Markdown לרשימת הדרישות`} c={<Button icon={<Download size={15} />} onClick={() => exportFeedback(feedback)}>ייצוא</Button>} />
          <Row t="איפוס נתוני ההדגמה" d="מחזיר את כל המסכים למצב ההתחלתי (המשוב נשמר)" c={<Button variant="danger" icon={<RotateCcw size={15} />} onClick={() => { resetDemo(); toast("נתוני ההדגמה אופסו", "success"); }}>איפוס</Button>} />
        </Card>
      </div>
    </div>
  );
}
