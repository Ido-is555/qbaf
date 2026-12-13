export type KType = "law" | "precedent" | "doctrine";
export interface KItem { id: string; type: KType; title: string; cite: string; summary: string; args: string[]; relevance: number; tags: string[] }

/**
 * Legal knowledge base used by the Legal Knowledge Agent.
 * Statute references are real section numbers but summaries are paraphrased for the demo;
 * all case-law citations are fictional placeholders.
 */
export const KB: KItem[] = [
  { id: "K1", type: "law", title: "גניבה", cite: "חוק העונשין, התשל\"ז-1977, ס' 384", summary: "הגדרת העונש לעבירת הגניבה. רכיב יסודי של הטענה המרכזית בכתב האישום.", args: ["C0"], relevance: 0.96, tags: ["רכוש", "יסודות העבירה"] },
  { id: "K2", type: "law", title: "התפרצות למקום עסק", cite: "חוק העונשין, התשל\"ז-1977, ס' 407(ב)", summary: "התפרצות לבניין שאינו משמש למגורים בכוונה לבצע עבירה. נדרש להוכיח את נוכחות הנאשם בזירה.", args: ["C0"], relevance: 0.94, tags: ["רכוש", "יסודות העבירה"] },
  { id: "K3", type: "doctrine", title: "זהירות בזיהוי על ידי עד ראייה יחיד", cite: "הלכה פסוקה — ע\"פ 0000/18 פלוני נ' מדינת ישראל (בדיוני)", summary: "זיהוי על ידי עד יחיד מחייב בחינה של תנאי התצפית: תאורה, מרחק, משך, היכרות מוקדמת וחשיפה לחומרי חקירה.", args: ["P1", "D3", "D5"], relevance: 0.92, tags: ["זיהוי", "עדות"] },
  { id: "K4", type: "doctrine", title: "אליבי שנמסר באיחור (\"אליבי כבוש\")", cite: "הלכה פסוקה — ע\"פ 0000/16 אלמוני נ' מדינת ישראל (בדיוני)", summary: "אליבי שלא נמסר בהזדמנות הראשונה עשוי לקבל משקל מופחת, אלא אם ניתן הסבר סביר לאיחור.", args: ["P6", "D1"], relevance: 0.89, tags: ["אליבי", "משקל ראיות"] },
  { id: "K5", type: "doctrine", title: "טביעת אצבע והסבר תמים", cite: "הלכה פסוקה — ע\"פ 0000/19 פלוני נ' מדינת ישראל (בדיוני)", summary: "טביעת אצבע יכולה לבסס נוכחות, אך משקלה תלוי בהיעדר הסבר תמים ובאפשרות לתארך את הטבעתה.", args: ["P3", "D7", "P5"], relevance: 0.9, tags: ["ראיות פורנזיות"] },
  { id: "K6", type: "doctrine", title: "ראיות נסיבתיות — בחינה מצטברת", cite: "הלכה פסוקה — ע\"פ 0000/15 מדינת ישראל נ' פלוני (בדיוני)", summary: "בחינה תלת-שלבית: משקל כל ראיה, הסקה מצטברת, ובחינת הסבר חלופי סביר של הנאשם.", args: ["C0", "P2", "P9"], relevance: 0.86, tags: ["נסיבתיות", "ספק סביר"] },
  { id: "K7", type: "law", title: "עדות מפי השמועה ואמרות חוץ", cite: "פקודת הראיות [נוסח חדש], התשל\"א-1971 — עקרונות כלליים", summary: "מידע שמקורו באדם אחר אינו מהווה ראיה עצמאית לאמיתות תוכנו. רלוונטי לדו\"ח המשטרה ולעדות ע\"ת 2.", args: ["P4", "P8", "D10"], relevance: 0.84, tags: ["עדות", "תלות מקורות"] },
  { id: "K8", type: "doctrine", title: "משקל נתוני איכון סלולרי", cite: "פסיקה מנחה — ת\"פ 0000/21 מדינת ישראל נ' אלמוני (בדיוני)", summary: "נתוני אנטנה מצביעים על אזור כיסוי ולא על מיקום מדויק; משקלם תלוי בצפיפות האנטנות באזור.", args: ["D8", "P7"], relevance: 0.81, tags: ["ראיות דיגיטליות", "אליבי"] },
];

export const K_TYPE_LABEL: Record<KType, string> = { law: "חקיקה", precedent: "פסיקה", doctrine: "הלכה / דוקטרינה" };

export const CORPORA = [
  { name: "פסקי דין בעברית (קורפוס הפרויקט)", count: "1,240", unit: "פסקי דין", status: "בבנייה" },
  { name: "Mining Legal Arguments — ECHR", count: "373", unit: "פסקי דין · 15,205 קטעי טיעון", status: "מתויג" },
  { name: "MADON — בתי המשפט העליונים בצ'כיה", count: "272", unit: "פסקי דין · 9,183 פסקאות", status: "מתויג" },
  { name: "חקיקה ראשית", count: "38", unit: "חוקים ופקודות", status: "מאונדקס" },
];

export const kbFor = (argId: string) => KB.filter((k) => k.args.includes(argId));

/** Ground-truth outcome for the "existing judgment" mode (fictional). */
export const ACTUAL_RULING = { side: "prosecution" as const, label: "הנאשם הורשע (הכרעה בדיונית)", date: "02.11.2026" };
