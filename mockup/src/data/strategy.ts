import { ARGS, DOC, ROOT } from "./case";
import { CONTRIB, PRESETS, RANKED, ROOT_ORIG, bestSet, scenarioRoot, EMPTY } from "../engine/model";
import { fmt, fmtDelta } from "../engine/dfquad";

export const QUESTIONS = [
  { id: "critical", q: "מהם הטיעונים הקריטיים ביותר בתיק?" },
  { id: "remove-eye", q: "מה יקרה אם עדות הראייה תוסר?" },
  { id: "dependency", q: "אילו ראיות תלויות באותו מקור?" },
  { id: "contradictions", q: "האם קיימות סתירות בעדויות?" },
  { id: "review", q: "אילו טיעונים דורשים בדיקה נוספת?" },
  { id: "set", q: "מהי קבוצת הטיעונים המשפיעה ביותר?" },
] as const;
export type QId = (typeof QUESTIONS)[number]["id"];

export const TOOL_STEPS = [
  "Reading argument graph",
  "Retrieving evidence references",
  "Running DF-QuAD simulations",
  "Comparing alternative scenarios",
  "Ranking argument influence",
  "Generating analytical report",
];

export type Severity = "critical" | "high" | "medium";
export interface Finding {
  id: string; severity: Severity; title: string; body: string; evidence: string[]; sources: string[];
  impact: number; impactLabel: string; action: string; nodeId: string; preset?: string;
}

const A = (id: string) => ARGS.find((a) => a.id === id)!;
export const src = (argId: string) => {
  const p = DOC.find((d) => d.id === A(argId).paraId);
  return p ? `עמ' ${p.page}, פס' ${p.num}` : "—";
};
const rootWithout = (ids: string[]) => scenarioRoot({ ...EMPTY, removed: ids });
const presetRoot = (id: string) => scenarioRoot(PRESETS.find((p) => p.id === id)!);

export function answer(q: QId): { summary: string; findings: Finding[] } {
  switch (q) {
    case "critical": {
      const [d1, p1, p6] = ["D1", "P1", "P6"];
      return {
        summary: `דירוג לפי השפעה נגדית (counterfactual): עבור כל טיעון חושבה עוצמת הטענה המרכזית ללא הטיעון. ארבעת הטיעונים בעלי ההשפעה הגבוהה ביותר: ${RANKED.slice(0, 4).map(([id]) => A(id).title).join(", ")}.`,
        findings: [
          { id: "f-crit-p1", severity: "critical", title: "תלות משמעותית בעדות ראייה יחידה", body: "שלושה טיעונים במבנה הנוכחי מסתמכים על אותו מקור מידע. הסרת העדות משפיעה באופן משמעותי על עוצמת הטענה המרכזית במודל, ומעבירה אותה אל מתחת לנקודת האיזון (0.50).", evidence: ["E-01", "E-03", "E-04"], sources: [src(p1), src("P4"), src("P8")], impact: -CONTRIB[p1], impactLabel: "שינוי בעוצמת הטענה המרכזית בהסרת הטיעון", action: "לבחון את נסיבות הזיהוי ואת עצמאות הראיות הנשענות עליו", nodeId: p1, preset: "no-eyewitness" },
          { id: "f-crit-d1", severity: "critical", title: "האליבי הוא הטיעון המשפיע ביותר במודל", body: "טענת האליבי היא התקיפה הישירה היחידה על הטענה המרכזית. ללא האליבי, עוצמת הטענה המרכזית עולה באופן חד — כלומר זהו מוקד המחלוקת המהותי בתיק.", evidence: ["E-09", "E-10"], sources: [src(d1), src("D8")], impact: -CONTRIB[d1], impactLabel: "שינוי בעוצמה בהסרת האליבי", action: "לאמת את נתוני האיכון ואת עדות בת הזוג מול מקורות חיצוניים", nodeId: d1, preset: "strong-alibi" },
          { id: "f-crit-p6", severity: "high", title: "טענת האיחור מחלישה את האליבי", body: "העובדה שהאליבי לא נמסר בחקירה מחלישה את טענת ההגנה. זהו הטיעון השלישי בהשפעתו על הטענה המרכזית, אף שאינו מתייחס ישירות לשאלת הנוכחות בזירה.", evidence: [], sources: [src(p6)], impact: -CONTRIB[p6], impactLabel: "שינוי בעוצמה בהסרת הטיעון", action: "לבחון האם קיים הסבר מתועד לאי-מסירת האליבי בחקירה", nodeId: p6 },
        ],
      };
    }
    case "remove-eye": {
      const after = presetRoot("no-eyewitness");
      return {
        summary: `בוצעה סימולציית DF-QuAD ללא טיעון P1. עוצמת הטענה המרכזית יורדת מ-${fmt(ROOT_ORIG)} ל-${fmt(after)} (${fmtDelta(after - ROOT_ORIG)}). שני טיעונים תומכים (P4, P8) מאבדים את השפעתם, משום שהם מתחברים לטענה דרך העדות בלבד.`,
        findings: [
          { id: "f-eye-1", severity: "critical", title: "המסקנה עוברת את נקודת האיזון", body: `ללא עדות הראייה, עוצמת הטיעונים התומכים (${fmt(1 - (1 - 0.318) * (1 - 0.336))} במצטבר) נמוכה מעוצמת האליבי, והמודל נוטה לטובת עמדת ההגנה.`, evidence: ["E-01"], sources: [src("P1")], impact: after - ROOT_ORIG, impactLabel: "שינוי בעוצמת הטענה המרכזית", action: "להציג את התרחיש בסימולטור ולבחון אילו ראיות עצמאיות יכולות לפצות", nodeId: "P1", preset: "no-eyewitness" },
          { id: "f-eye-2", severity: "medium", title: "המצלמות וטביעת האצבע אינן מספיקות לבדן", body: "שתי הראיות הפיזיות מוחלשות על ידי טענות נגד (איכות צילום, הסבר תמים) ועוצמתן הנוכחית נמוכה מ-0.35.", evidence: ["E-05", "E-07"], sources: [src("P2"), src("P3")], impact: rootWithout(["P1", "P2", "P3"]) - ROOT_ORIG, impactLabel: "הסרת שלוש הראיות המרכזיות יחד", action: "לבחון חוות דעת משלימה לתיעוד המצלמות", nodeId: "P2" },
        ],
      };
    }
    case "dependency": {
      const once = rootWithout(["P4", "P8"]);
      return {
        summary: "זוהו שלושה פריטי מידע הנשענים על מקור יחיד (ע\"ת 1): העדות עצמה, דו\"ח הפעולה המשטרתי ועדות ע\"ת 2. במודל הנוכחי הם נספרים כתמיכות נפרדות.",
        findings: [
          { id: "f-dep-1", severity: "high", title: "חשש לספירה כפולה של תמיכה בזיהוי", body: "דו\"ח המשטרה מצטט את ע\"ת 1, וע\"ת 2 שמעה את פרטי הלבוש מפיו. ספירת המקור פעם אחת בלבד מורידה את עוצמת הטענה המרכזית.", evidence: ["E-01", "E-03", "E-04"], sources: [src("P1"), src("P4"), src("P8")], impact: once - ROOT_ORIG, impactLabel: "שינוי בעוצמה בספירת המקור פעם אחת", action: "לאשר או לדחות את זיהוי התלות במסך אימות הראיות", nodeId: "P4", preset: "combined" },
        ],
      };
    }
    case "contradictions":
      return {
        summary: "אותרו שתי סתירות אפשריות ואי-התאמה אחת בין ראיות פיזיות לבין עדות.",
        findings: [
          { id: "f-con-1", severity: "high", title: "סתירה בתיאור הלבוש בין גרסאות העד", body: "בהודעה הראשונה תואר מעיל כהה ובבית המשפט חולצה בהירה עם כובע. המעיל שנתפס בבית הנאשם תואם דווקא לגרסה הראשונה.", evidence: ["E-02", "E-08"], sources: [src("D4"), src("P9")], impact: -CONTRIB["D4"], impactLabel: "השפעת טענת הסתירה", action: "להשוות את שתי ההודעות ולבדוק את נסיבות גביית ההודעה הראשונה", nodeId: "D4" },
          { id: "f-con-2", severity: "medium", title: "אי התאמה בחותמות הזמן", body: "שעון המצלמות מקדים ב-12 דקות את רישומי האזעקה. כל עוד הפער אינו מוסבר, משקל התיעוד מופחת.", evidence: ["E-05", "E-06"], sources: [src("D2")], impact: -CONTRIB["D2"], impactLabel: "השפעת אי ההתאמה", action: "לבקש נתוני כיול של מערכות התיעוד", nodeId: "D2" },
        ],
      };
    case "review": {
      const rev = ARGS.filter((a) => a.review).map((a) => a.id);
      return {
        summary: `${rev.length} טיעונים סומנו על ידי הסוכנים כדורשים בדיקה אנושית: ${rev.join(", ")}. הסימון נובע מתלות במקור משותף, סתירה, או ביטחון חילוץ נמוך.`,
        findings: [
          { id: "f-rev-1", severity: "high", title: "טיעון שנוצר על ידי Critic Agent", body: "הטיעון \"דו\"ח המשטרה אינו ראיה עצמאית\" הוא הסקה של הסוכן ואינו טענה מפורשת של צד. ביטחון החילוץ: 0.78.", evidence: ["E-03"], sources: [src("D10")], impact: -CONTRIB["D10"], impactLabel: "השפעת הטיעון", action: "לאשר או לדחות את הטיעון במפקח הטיעונים", nodeId: "D10" },
          { id: "f-rev-2", severity: "medium", title: "עדה שנייה — ביטחון חילוץ נמוך", body: "קשר התמיכה בין עדות ע\"ת 2 לזיהוי סומן לבדיקה: חלק מהעדות אינו תצפית עצמאית.", evidence: ["E-04"], sources: [src("P8")], impact: -CONTRIB["P8"], impactLabel: "השפעת הטיעון", action: "לבדוק את הקשר במפת הטיעונים", nodeId: "P8" },
        ],
      };
    }
    case "set": {
      const b = bestSet(3);
      return {
        summary: `חיפוש ממצה על כל צירופי שלושה טיעונים (1,140 סימולציות). הצירוף שהסרתו משנה את הטענה המרכזית במידה הרבה ביותר: ${b.ids.map((i) => `${i} (${A(i).title})`).join(", ")}.`,
        findings: [
          { id: "f-set-1", severity: "critical", title: "קבוצת הטיעונים המשפיעה ביותר", body: `הסרה משותפת של ${b.ids.join(", ")} משנה את עוצמת הטענה המרכזית מ-${fmt(ROOT_ORIG)} ל-${fmt(ROOT_ORIG + b.delta)}. הקבוצה משקפת את שני מוקדי המחלוקת: האליבי ושרשרת התמיכה בו.`, evidence: [], sources: b.ids.map(src), impact: b.delta, impactLabel: "שינוי בהסרת הקבוצה", action: "למקד את ההכנה המשפטית בטיעונים אלה", nodeId: b.ids[0] },
        ],
      };
    }
  }
}

export const ROOT_ID = ROOT;
