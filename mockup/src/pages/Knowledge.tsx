import { useState } from "react";
import { BookOpen, Check, Database, Gavel, Library, Scale, Search, Upload } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, PageHeader, Segmented, SimTag, cx } from "../components/ui";
import { CORPORA, KB, K_TYPE_LABEL, ACTUAL_RULING, type KType } from "../data/knowledge";
import { ROOT_ORIG } from "../engine/model";
import { fmt } from "../engine/dfquad";
import { verdictOf } from "../components/Verdict";

const TYPE_ICON: Record<KType, React.ElementType> = { law: BookOpen, precedent: Gavel, doctrine: Scale };

export default function Knowledge() {
  const { argById, select, go, toast, docMode } = useApp();
  const [q, setQ] = useState("");
  const [t, setT] = useState<"all" | KType>("all");
  const items = KB.filter((k) => (t === "all" || k.type === t) && (k.title + k.summary + k.cite + k.tags.join(" ")).includes(q));
  const model = verdictOf(ROOT_ORIG);
  const agree = (ROOT_ORIG > 0.5 ? "prosecution" : "defense") === ACTUAL_RULING.side;
  return (
    <div>
      <PageHeader title="מאגר ידע משפטי" sub="חקיקה, הלכות ופסקי דין קיימים שעליהם נשען Legal Knowledge Agent בבניית הגרף"
        badge={<SimTag kind="ai" />}
        actions={<Button icon={<Upload size={15} />} onClick={() => toast("בגרסה המלאה: פסקי דין שיועלו יעובדו ויתווספו למאגר", "info")}>הוספת פסקי דין למאגר</Button>} />

      <div className="grid grid-cols-4 gap-4 mb-5">
        {CORPORA.map((c) => (
          <div key={c.name} className="card px-4 py-3">
            <div className="flex items-center gap-2 text-[12.5px] text-muted"><Database size={14} />{c.name}</div>
            <div className="mono text-[24px] font-semibold mt-1">{c.count}</div>
            <div className="flex items-center justify-between text-[11.5px] text-muted"><span>{c.unit}</span><Chip className="text-muted border-line">{c.status}</Chip></div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-5">
        <Card pad={false} title="מקורות נורמטיביים שאוחזרו לתיק" sub={`${KB.length} מקורות · מקושרים ל-${new Set(KB.flatMap((k) => k.args)).size} טיעונים`}
          action={<div className="flex items-center gap-2">
            <div className="relative"><Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש במאגר" className="w-44 h-8 rounded-md border border-line bg-surface-2 pr-8 pl-2 text-[12.5px] outline-none focus:border-brand" /></div>
            <Segmented size="sm" value={t} onChange={setT} options={[{ value: "all", label: "הכל" }, { value: "law", label: "חקיקה" }, { value: "doctrine", label: "הלכות" }]} />
          </div>}>
          <div className="divide-y divide-line/60">
            {items.map((k) => {
              const I = TYPE_ICON[k.type];
              return (
                <div key={k.id} className="px-4 py-3.5 flex gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#0891B2]/10 text-[#0891B2] flex items-center justify-center shrink-0"><I size={17} /></span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2"><span className="text-[14px] font-semibold">{k.title}</span><Chip className="text-muted border-line">{K_TYPE_LABEL[k.type]}</Chip><span className="mono text-[11px] text-faint">{k.id}</span></div>
                    <div className="text-[12px] text-muted mt-0.5">{k.cite}</div>
                    <p className="text-[13px] text-ink/85 mt-1.5 leading-relaxed">{k.summary}</p>
                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                      <span className="text-[11.5px] text-muted">מקושר לטיעונים:</span>
                      {k.args.map((id) => (
                        <button key={id} onClick={() => { select(id); go("map"); }} className="h-6 px-2 rounded-md border border-line text-[11.5px] hover:bg-surface-2 cursor-pointer"><span className="mono text-muted">{id}</span> {argById(id)?.title}</button>
                      ))}
                    </div>
                  </div>
                  <div className="w-24 shrink-0 text-left">
                    <div className="text-[11px] text-muted">רלוונטיות</div>
                    <div className="mono text-[15px] font-semibold">{fmt(k.relevance)}</div>
                    <div className="h-1.5 rounded-full bg-surface-2 mt-1 ltr"><div className="h-full rounded-full bg-[#0891B2]" style={{ width: `${k.relevance * 100}%` }} /></div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-4 py-2.5 border-t border-line text-[11.5px] text-muted">מספרי הסעיפים מתייחסים לחקיקה הישראלית; התקצירים מנוסחים לצורך ההדגמה, ואסמכתאות הפסיקה בדיוניות.</div>
        </Card>

        <div className="space-y-4">
          <Card title="השוואה להכרעה בפועל" sub="מצב 'פסק דין קיים' — בסיס לאבלואציה">
            <div className="space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between rounded-lg bg-surface-2 p-2.5"><span className="text-muted">תוצאת המודל</span><b style={{ color: model.color }}>{model.short} ({fmt(ROOT_ORIG)})</b></div>
              <div className="flex items-center justify-between rounded-lg bg-surface-2 p-2.5"><span className="text-muted">הכרעת בית המשפט</span><b>{ACTUAL_RULING.label}</b></div>
              <div className={cx("flex items-center gap-2 rounded-lg p-2.5 font-semibold", agree ? "bg-verified/10 text-verified" : "bg-attack/10 text-attack")}><Check size={15} />{agree ? "המודל תואם להכרעה" : "המודל אינו תואם להכרעה"}</div>
              {docMode === "new" && <div className="text-[12px] text-warn">התיק מוגדר כ"תיק חדש" — אין הכרעה להשוואה; מוצגת השוואה לדוגמה.</div>}
            </div>
          </Card>
          <Card title="מדדי אבלואציה מתוכננים" sub="יימדדו מול נתוני אמת מתויגים">
            <div className="space-y-2 text-[12.5px]">
              {[["חילוץ טיעונים", "Precision / Recall / F1 מול תיוג ידני"], ["סיווג קשרים", "Accuracy של תמיכה / תקיפה"], ["התאמת תוצאה", "שיעור התאמה בין נטיית המודל להכרעה"], ["עיגון במקור", "שיעור ציטוטים שאומתו בטקסט"]].map(([k, v]) => (
                <div key={k} className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-brand mt-1.5" /><span><b>{k}</b> — <span className="text-muted">{v}</span></span></div>
              ))}
            </div>
          </Card>
          <div className="rounded-[10px] border border-[#0891B2]/25 bg-[#0891B2]/5 p-4 text-[12.5px] leading-relaxed">
            <div className="flex items-center gap-2 font-semibold text-[#0891B2] text-[13.5px] mb-1"><Library size={15} />איך זה עובד</div>
            Legal Knowledge Agent מסווג את סוג ההליך, מאחזר מהמאגר (RAG) סעיפי חוק והלכות רלוונטיים, ומקשר כל מקור לטיעונים שהוא משפיע עליהם. הקישור משמש את Critic Agent לבדיקת תקינות קשרים, ומוצג למשתמש כ"בסיס נורמטיבי" במפקח הטיעונים.
          </div>
        </div>
      </div>
    </div>
  );
}
