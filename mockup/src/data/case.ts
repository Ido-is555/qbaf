import type { QEdge } from "../engine/dfquad";

export type AgentId = "prosecution" | "defense" | "evidence" | "legal" | "critic" | "strategy";
export type Side = "prosecution" | "defense";
export type Kind = "conclusion" | "claim" | "evidence" | "counter";
export type Verification = "verified" | "partial" | "contradiction" | "missing" | "hypothetical";

export interface Argument {
  id: string;
  title: string;
  text: string;
  side: Side;
  kind: Kind;
  speaker: string;
  base: number;
  confidence: number;
  verification: Verification;
  paraId: string;
  quote: string;
  agent: AgentId;
  review?: boolean;
  evidence?: string[];
  hypothetical?: boolean;
}

export interface Edge extends QEdge { id: string; note?: string; review?: boolean }

export const ROOT = "C0";

export const CASE = {
  title: "מדינת ישראל נ' א' כהן — תיק הדגמה",
  short: "מדינת ישראל נ' א' כהן",
  number: "DEMO-2026-001",
  court: "בית משפט השלום (בדיוני)",
  type: "הכרעת דין — פלילי",
  pages: 48,
  paragraphs: 36,
  fileName: "DEMO-2026-001_hachraat-din.pdf",
  fileSize: "2.4 MB",
  offense: "התפרצות למקום עסק וגניבה",
  eventDate: "14.3.2026",
  judge: "כב' השופטת ר' לוי (בדיונית)",
  description:
    "תיק פלילי בדיוני שעניינו גניבה נטענת מחנות אלקטרוניקה. השאלה המרכזית היא האם הוכח כי הנאשם נכח בזירה וביצע את המעשה המיוחס לו.",
};

export interface Paragraph { id: string; page: number; num: number; heading?: string; text: string }

export const DOC: Paragraph[] = [
  { id: "p1", page: 1, num: 1, heading: "כתב האישום", text: "כתב האישום מייחס לנאשם, א' כהן, עבירת התפרצות למקום עסק וגניבה, לפי סעיפים 407(ב) ו-384 לחוק העונשין. על פי הנטען, ביום 14.3.2026 בסמוך לשעה 22:40, פרץ הנאשם לחנות \"טכנו-סיטי\" ברחוב העצמאות ונטל ממנה מחשבים ניידים וטלפונים בשווי כולל של כ-38,000 ש\"ח." },
  { id: "p2", page: 1, num: 2, text: "הנאשם כפר במיוחס לו. לטענתו, בשעת האירוע שהה בביתו שבשכונת נווה זאב, ואין לו כל קשר לאירוע. השאלה המרכזית העומדת להכרעה היא האם הוכח כי הנאשם נכח בזירה וביצע את המעשה המיוחס לו." },
  { id: "p7", page: 4, num: 7, heading: "עדות עד הראייה", text: "עד התביעה מס' 1, מר ד' לוי, המשמש כשומר בחניון הסמוך, העיד כי ראה אדם יוצא מהחנות כשבידיו תיק גדול, וכי זיהה בוודאות את הנאשם, שאותו הכיר מפגישות קודמות באזור." },
  { id: "p8", page: 4, num: 8, text: "בחקירתו הנגדית אישר העד כי הפנס ברחוב היה כבוי באותו ערב, וכי צפה באדם ממרחק של כ-25 מטרים, במשך שניות ספורות בלבד." },
  { id: "p9", page: 4, num: 9, text: "בהודעתו הראשונה במשטרה מסר העד כי האדם שראה לבש מעיל כהה, ואילו בעדותו בבית המשפט תיאר חולצה בהירה עם כובע. העד לא סיפק הסבר מניח את הדעת לפער זה." },
  { id: "p10", page: 5, num: 10, text: "עוד עלה כי בטרם נערך מסדר הזיהוי, הוצגו לעד קטעים מצילומי מצלמות האבטחה של החנות, דבר העלול להשפיע על עצמאות הזיהוי." },
  { id: "p12", page: 6, num: 12, heading: "עדויות נוספות ודו\"ח המשטרה", text: "עדת התביעה מס' 2, גב' מ' שרון, תיארה אדם בעל מבנה גוף דומה לזה של הנאשם. מעדותה עלה כי את פרטי הלבוש שמעה לראשונה מפי מר לוי בזירה עצמה." },
  { id: "p13", page: 6, num: 13, text: "דו\"ח הפעולה של רס\"ב י' אברהם, שנערך בליל האירוע, קובע כי \"החשוד זוהה על ידי עד במקום\". הדו\"ח אינו מפרט מקור זיהוי נוסף מלבד מר לוי." },
  { id: "p16", page: 9, num: 16, heading: "תיעוד מצלמות האבטחה", text: "מצלמות האבטחה של החנות תיעדו דמות הנכנסת לחנות בשעה 22:41 ויוצאת ממנה כעבור כשש דקות. לטענת המאשימה, מבנה הגוף וההליכה של הדמות תואמים לאלה של הנאשם." },
  { id: "p17", page: 9, num: 17, text: "ההגנה הצביעה על כך שהצילום מטושטש ונעשה ברזולוציה נמוכה, כך שתווי פני הדמות אינם ניתנים לזיהוי." },
  { id: "p18", page: 10, num: 18, text: "עוד נמצא כי שעון מערכת המצלמות מקדים בכ-12 דקות את רישומי מערכת האזעקה, שלפיהם הפריצה החלה בשעה 22:29. פער זה לא הוסבר על ידי המאשימה." },
  { id: "p19", page: 10, num: 19, text: "בחיפוש שנערך בבית הנאשם נתפס מעיל כהה עם רצועות מחזירות אור, הדומה לפריט הנראה בתיעוד." },
  { id: "p22", page: 12, num: 22, heading: "טביעת האצבע", text: "על משטח הזכוכית של ויטרינת התצוגה נמצאה טביעת אצבע, אשר לפי חוות דעת המעבדה הושוותה לטביעת אצבעו של הנאשם. מומחית מז\"פ העידה כי נמצאו 14 נקודות השוואה תואמות." },
  { id: "p24", page: 13, num: 24, text: "הנאשם הסביר כי ביקר בחנות כלקוח כשבוע לפני האירוע, ונגע בויטרינה בעת שבחן טלפונים. לא ניתן לקבוע מתי הוטבעה טביעת האצבע." },
  { id: "p25", page: 13, num: 25, text: "המאשימה טענה מנגד כי לא הוצגה קבלה או תיעוד אחר לביקור הקודם בחנות." },
  { id: "p27", page: 15, num: 27, heading: "טענת האליבי", text: "לגרסת הנאשם, בין השעות 21:30 ל-23:30 שהה בביתו יחד עם בת זוגו, וצפה עמה בשידור טלוויזיה." },
  { id: "p28", page: 15, num: 28, text: "בת זוגו של הנאשם, גב' נ' כהן, אישרה את גרסתו, אך בחקירתה הנגדית לא זכרה פרטים נוספים מאותו ערב." },
  { id: "p29", page: 16, num: 29, text: "המאשימה טענה כי טענת האליבי הועלתה לראשונה רק בשלב העדות, ולא נמסרה בחקירה במשטרה." },
  { id: "p31", page: 18, num: 31, heading: "נתוני איכון הטלפון הנייד", text: "מומחה ההגנה, מר ה' דוד, הציג נתוני איכון מהם עולה כי הטלפון הנייד של הנאשם התחבר בשעות הרלוונטיות לאנטנה המשרתת את שכונת נווה זאב." },
  { id: "p32", page: 18, num: 32, text: "מנגד, מומחה התביעה ציין כי טווח הכיסוי של האנטנה מגיע עד כ-3 ק\"מ, ועשוי לכלול גם את אזור החנות." },
  { id: "p35", page: 21, num: 35, heading: "דיון והכרעה", text: "הלכה היא כי זיהוי על ידי עד ראייה יחיד מחייב בחינה זהירה של נסיבות הזיהוי, ובכלל זה תנאי התאורה, המרחק ומשך התצפית, וכן חשיפה מוקדמת של העד לחומרי חקירה." },
  { id: "p36", page: 21, num: 36, text: "בית המשפט נדרש לבחון האם הראיות הנסיבתיות, במצטבר, מבססות את אשמת הנאשם מעבר לספק סביר, תוך מתן משקל לטענות ההגנה." },
];

export const ARGS: Argument[] = [
  { id: "C0", title: "הנאשם ביצע את העבירה המיוחסת לו", text: "המאשימה טוענת כי הנאשם פרץ לחנות \"טכנו-סיטי\" ביום 14.3.2026 ונטל ממנה מחשבים ניידים וטלפונים בשווי כ-38,000 ש\"ח.", side: "prosecution", kind: "conclusion", speaker: "המאשימה", base: 0.5, confidence: 0.97, verification: "verified", paraId: "p2", quote: "האם הוכח כי הנאשם נכח בזירה וביצע את המעשה המיוחס לו", agent: "prosecution" },
  { id: "P1", title: "עד הראייה זיהה את הנאשם", text: "ע\"ת 1, מר ד' לוי, העיד כי זיהה בוודאות את הנאשם יוצא מהחנות כשבידיו תיק גדול, וכי הכיר אותו מפגישות קודמות באזור.", side: "prosecution", kind: "evidence", speaker: "המאשימה (ע\"ת 1)", base: 0.9, confidence: 0.93, verification: "partial", paraId: "p7", quote: "זיהה בוודאות את הנאשם, שאותו הכיר מפגישות קודמות באזור", agent: "prosecution", review: true, evidence: ["E-01"] },
  { id: "P2", title: "תיעוד מצלמות האבטחה", text: "מצלמות החנות תיעדו דמות שמבנה גופה והליכתה תואמים, לטענת המאשימה, לאלה של הנאשם.", side: "prosecution", kind: "evidence", speaker: "המאשימה", base: 0.6, confidence: 0.9, verification: "verified", paraId: "p16", quote: "מבנה הגוף וההליכה של הדמות תואמים לאלה של הנאשם", agent: "prosecution", evidence: ["E-05"] },
  { id: "P3", title: "נמצאה טביעת אצבע בזירה", text: "על ויטרינת התצוגה נמצאה טביעת אצבע שהושוותה לזו של הנאשם (14 נקודות השוואה תואמות).", side: "prosecution", kind: "evidence", speaker: "המאשימה (מז\"פ)", base: 0.75, confidence: 0.95, verification: "verified", paraId: "p22", quote: "נמצאה טביעת אצבע, אשר לפי חוות דעת המעבדה הושוותה לטביעת אצבעו של הנאשם", agent: "prosecution", evidence: ["E-07"] },
  { id: "P4", title: "דו\"ח המשטרה מאשר את הזיהוי", text: "דו\"ח הפעולה של רס\"ב אברהם קובע כי החשוד זוהה על ידי עד במקום.", side: "prosecution", kind: "evidence", speaker: "המאשימה (רס\"ב אברהם)", base: 0.6, confidence: 0.88, verification: "partial", paraId: "p13", quote: "החשוד זוהה על ידי עד במקום", agent: "evidence", review: true, evidence: ["E-03"] },
  { id: "P5", title: "לא הוצג תיעוד לביקור הקודם", text: "המאשימה טוענת כי לא הוצגה קבלה או תיעוד אחר התומך בגרסת הביקור הקודם בחנות.", side: "prosecution", kind: "counter", speaker: "המאשימה", base: 0.35, confidence: 0.86, verification: "verified", paraId: "p25", quote: "לא הוצגה קבלה או תיעוד אחר לביקור הקודם בחנות", agent: "prosecution" },
  { id: "P6", title: "טענת האליבי הועלתה באיחור", text: "האליבי לא נמסר בחקירה במשטרה והועלה לראשונה רק בשלב העדות.", side: "prosecution", kind: "counter", speaker: "המאשימה", base: 0.55, confidence: 0.9, verification: "verified", paraId: "p29", quote: "טענת האליבי הועלתה לראשונה רק בשלב העדות, ולא נמסרה בחקירה במשטרה", agent: "prosecution" },
  { id: "P7", title: "טווח האנטנה כולל את אזור החנות", text: "לפי מומחה התביעה, טווח הכיסוי של האנטנה מגיע עד כ-3 ק\"מ ועשוי לכלול את אזור החנות.", side: "prosecution", kind: "counter", speaker: "המאשימה (מומחה)", base: 0.6, confidence: 0.86, verification: "partial", paraId: "p32", quote: "טווח הכיסוי של האנטנה מגיע עד כ-3 ק\"מ, ועשוי לכלול גם את אזור החנות", agent: "prosecution", evidence: ["E-10"] },
  { id: "P8", title: "עדה שנייה תיארה מבנה גוף תואם", text: "ע\"ת 2, גב' מ' שרון, תיארה אדם בעל מבנה גוף דומה לזה של הנאשם.", side: "prosecution", kind: "evidence", speaker: "המאשימה (ע\"ת 2)", base: 0.5, confidence: 0.84, verification: "partial", paraId: "p12", quote: "תיארה אדם בעל מבנה גוף דומה לזה של הנאשם", agent: "prosecution", review: true, evidence: ["E-04"] },
  { id: "P9", title: "מעיל תואם נתפס בבית הנאשם", text: "בחיפוש בבית הנאשם נתפס מעיל כהה עם רצועות מחזירות אור, הדומה לפריט הנראה בתיעוד.", side: "prosecution", kind: "evidence", speaker: "המאשימה", base: 0.35, confidence: 0.8, verification: "partial", paraId: "p19", quote: "נתפס מעיל כהה עם רצועות מחזירות אור, הדומה לפריט הנראה בתיעוד", agent: "prosecution", evidence: ["E-08"] },
  { id: "D1", title: "לנאשם קיים אליבי", text: "לגרסת הנאשם, בין 21:30 ל-23:30 שהה בביתו בשכונת נווה זאב יחד עם בת זוגו.", side: "defense", kind: "claim", speaker: "ההגנה", base: 0.6, confidence: 0.91, verification: "partial", paraId: "p27", quote: "בין השעות 21:30 ל-23:30 שהה בביתו יחד עם בת זוגו", agent: "defense" },
  { id: "D2", title: "אי התאמה בין זמני האירוע", text: "שעון מערכת המצלמות מקדים בכ-12 דקות את רישומי האזעקה; הפער לא הוסבר.", side: "defense", kind: "counter", speaker: "ההגנה", base: 0.55, confidence: 0.87, verification: "contradiction", paraId: "p18", quote: "שעון מערכת המצלמות מקדים בכ-12 דקות את רישומי מערכת האזעקה", agent: "evidence", review: true, evidence: ["E-06"] },
  { id: "D3", title: "תנאי התאורה הקשו על הזיהוי", text: "הפנס ברחוב היה כבוי והתצפית נעשתה ממרחק של כ-25 מטרים, במשך שניות ספורות.", side: "defense", kind: "counter", speaker: "ההגנה", base: 0.4, confidence: 0.92, verification: "verified", paraId: "p8", quote: "הפנס ברחוב היה כבוי באותו ערב, וכי צפה באדם ממרחק של כ-25 מטרים", agent: "defense", evidence: ["E-11"] },
  { id: "D4", title: "קיימת סתירה בעדות", text: "בהודעה הראשונה תואר מעיל כהה, ובבית המשפט תוארה חולצה בהירה עם כובע — ללא הסבר.", side: "defense", kind: "counter", speaker: "ההגנה", base: 0.35, confidence: 0.89, verification: "contradiction", paraId: "p9", quote: "בהודעתו הראשונה במשטרה מסר העד כי האדם שראה לבש מעיל כהה, ואילו בעדותו בבית המשפט תיאר חולצה בהירה עם כובע", agent: "defense", review: true, evidence: ["E-02"] },
  { id: "D5", title: "העד נחשף לצילומים לפני הזיהוי", text: "לפני מסדר הזיהוי הוצגו לעד קטעים מצילומי המצלמות — דבר הפוגע בעצמאות הזיהוי.", side: "defense", kind: "counter", speaker: "ההגנה", base: 0.4, confidence: 0.9, verification: "verified", paraId: "p10", quote: "בטרם נערך מסדר הזיהוי, הוצגו לעד קטעים מצילומי מצלמות האבטחה", agent: "defense" },
  { id: "D6", title: "איכות הצילום נמוכה", text: "הצילום מטושטש וברזולוציה נמוכה; תווי הפנים אינם ניתנים לזיהוי.", side: "defense", kind: "counter", speaker: "ההגנה", base: 0.6, confidence: 0.94, verification: "verified", paraId: "p17", quote: "הצילום מטושטש ונעשה ברזולוציה נמוכה, כך שתווי פני הדמות אינם ניתנים לזיהוי", agent: "defense" },
  { id: "D7", title: "הסבר תמים לטביעת האצבע", text: "הנאשם ביקר בחנות כלקוח כשבוע לפני האירוע; לא ניתן לתארך את הטביעה.", side: "defense", kind: "counter", speaker: "ההגנה (הנאשם)", base: 0.85, confidence: 0.88, verification: "partial", paraId: "p24", quote: "ביקר בחנות כלקוח כשבוע לפני האירוע, ונגע בויטרינה בעת שבחן טלפונים", agent: "defense" },
  { id: "D8", title: "נתוני מיקום הטלפון הנייד", text: "נתוני איכון מראים כי הטלפון התחבר לאנטנה המשרתת את שכונת נווה זאב בשעות הרלוונטיות.", side: "defense", kind: "evidence", speaker: "ההגנה (מומחה)", base: 0.7, confidence: 0.9, verification: "partial", paraId: "p31", quote: "הטלפון הנייד של הנאשם התחבר בשעות הרלוונטיות לאנטנה המשרתת את שכונת נווה זאב", agent: "defense", evidence: ["E-10"] },
  { id: "D9", title: "בת הזוג אישרה את האליבי", text: "גב' נ' כהן אישרה את גרסת הנאשם, אך לא זכרה פרטים נוספים מאותו ערב.", side: "defense", kind: "evidence", speaker: "ההגנה (עדת הגנה)", base: 0.4, confidence: 0.83, verification: "missing", paraId: "p28", quote: "אישרה את גרסתו, אך בחקירתה הנגדית לא זכרה פרטים נוספים", agent: "defense", evidence: ["E-09"] },
  { id: "D10", title: "דו\"ח המשטרה אינו ראיה עצמאית", text: "הדו\"ח נשען על אותו עד ראייה ואינו מפרט מקור זיהוי נוסף — חשש לספירה כפולה.", side: "defense", kind: "counter", speaker: "Critic Agent (הסקה)", base: 0.4, confidence: 0.78, verification: "partial", paraId: "p13", quote: "הדו\"ח אינו מפרט מקור זיהוי נוסף מלבד מר לוי", agent: "critic", review: true },
];

export const EDGES: Edge[] = [
  { id: "e1", source: "P1", target: "C0", type: "support" },
  { id: "e2", source: "P2", target: "C0", type: "support" },
  { id: "e3", source: "P3", target: "C0", type: "support" },
  { id: "e4", source: "D1", target: "C0", type: "attack" },
  { id: "e5", source: "P8", target: "P1", type: "support", review: true, note: "Critic Agent: התמיכה נשענת על מידע שנמסר מפי ע\"ת 1 (מקור משותף)" },
  { id: "e6", source: "P4", target: "P1", type: "support", review: true, note: "Critic Agent: הדו\"ח מבוסס על אותו עד — ייתכן שאינו תמיכה עצמאית" },
  { id: "e7", source: "D3", target: "P1", type: "attack" },
  { id: "e8", source: "D4", target: "P1", type: "attack" },
  { id: "e9", source: "D5", target: "P1", type: "attack" },
  { id: "e10", source: "P9", target: "P2", type: "support" },
  { id: "e11", source: "D6", target: "P2", type: "attack" },
  { id: "e12", source: "D2", target: "P2", type: "attack", review: true, note: "Critic Agent: יש לוודא כיול שעוני המערכות לפני מתן משקל" },
  { id: "e13", source: "D7", target: "P3", type: "attack" },
  { id: "e14", source: "P5", target: "D7", type: "attack" },
  { id: "e15", source: "D10", target: "P4", type: "attack" },
  { id: "e16", source: "D8", target: "D1", type: "support" },
  { id: "e17", source: "D9", target: "D1", type: "support" },
  { id: "e18", source: "P6", target: "D1", type: "attack" },
  { id: "e19", source: "P7", target: "D8", type: "attack" },
];

export type EvStatus = Verification;
export interface Evidence {
  id: string; title: string; desc: string; paraId: string; argId: string;
  status: EvStatus; source: string; dependency: "independent" | "original" | "derived";
  agent: AgentId; note?: string;
}

export const EVIDENCE: Evidence[] = [
  { id: "E-01", title: "עדות עד הראייה (ע\"ת 1)", desc: "זיהוי הנאשם על ידי השומר בחניון הסמוך", paraId: "p7", argId: "P1", status: "partial", source: "S1", dependency: "original", agent: "evidence", note: "מקור ראשוני לזיהוי — פריטים E-03, E-04 נשענים עליו" },
  { id: "E-02", title: "הודעה ראשונה במשטרה — ע\"ת 1", desc: "תיאור לבוש שונה מהעדות בבית המשפט", paraId: "p9", argId: "D4", status: "contradiction", source: "S1", dependency: "original", agent: "critic", note: "סתירה בין גרסאות של אותו עד" },
  { id: "E-03", title: "דו\"ח פעולה — רס\"ב אברהם", desc: "\"החשוד זוהה על ידי עד במקום\"", paraId: "p13", argId: "P4", status: "partial", source: "S1", dependency: "derived", agent: "evidence", note: "מצטט את ע\"ת 1 — אינו מקור עצמאי" },
  { id: "E-04", title: "עדות ע\"ת 2 — גב' שרון", desc: "תיאור מבנה גוף; פרטי לבוש נשמעו מפי ע\"ת 1", paraId: "p12", argId: "P8", status: "partial", source: "S1", dependency: "derived", agent: "evidence", note: "חוזרת על מידע שמקורו בע\"ת 1" },
  { id: "E-05", title: "תיעוד מצלמות האבטחה", desc: "דמות נכנסת 22:41, יוצאת כעבור 6 דקות", paraId: "p16", argId: "P2", status: "verified", source: "S2", dependency: "independent", agent: "evidence" },
  { id: "E-06", title: "רישומי מערכת האזעקה", desc: "תחילת פריצה 22:29 — פער של 12 דקות מול המצלמות", paraId: "p18", argId: "D2", status: "contradiction", source: "S3", dependency: "independent", agent: "critic", note: "אי התאמה בין חותמות זמן" },
  { id: "E-07", title: "חוות דעת מז\"פ — טביעת אצבע", desc: "14 נקודות השוואה תואמות על ויטרינת התצוגה", paraId: "p22", argId: "P3", status: "verified", source: "S4", dependency: "independent", agent: "evidence" },
  { id: "E-08", title: "מעיל שנתפס בבית הנאשם", desc: "מעיל כהה עם רצועות מחזירות אור", paraId: "p19", argId: "P9", status: "partial", source: "S5", dependency: "independent", agent: "evidence" },
  { id: "E-09", title: "עדות בת הזוג (אליבי)", desc: "אישור כללי ללא פרטים תומכים", paraId: "p28", argId: "D9", status: "missing", source: "S6", dependency: "independent", agent: "defense", note: "אין תיעוד חיצוני התומך באליבי" },
  { id: "E-10", title: "נתוני איכון סלולרי", desc: "התחברות לאנטנה בנווה זאב; טווח כיסוי עד 3 ק\"מ", paraId: "p31", argId: "D8", status: "partial", source: "S7", dependency: "independent", agent: "evidence" },
  { id: "E-11", title: "תנאי התאורה בזירה", desc: "הפנס ברחוב היה כבוי — אין דו\"ח עירוני מאמת", paraId: "p8", argId: "D3", status: "missing", source: "S1", dependency: "independent", agent: "evidence", note: "מבוסס על עדות העד בלבד" },
];

export const SIDE_LABEL: Record<Side, string> = { prosecution: "תביעה", defense: "הגנה" };
export const KIND_LABEL: Record<Kind, string> = { conclusion: "מסקנה מרכזית", claim: "טענה", evidence: "ראיה", counter: "טענת נגד" };
export const VER_LABEL: Record<Verification, string> = {
  verified: "נמצא ביסוס", partial: "ביסוס חלקי", contradiction: "סתירה אפשרית", missing: "מידע חסר", hypothetical: "היפותטי",
};

export interface CaseRow {
  id: string; name: string; number: string; pages: number; args: number | null; critical: number | null;
  status: "done" | "review" | "running" | "queued"; updated: string; court: string; demo?: boolean;
}

export const CASES: CaseRow[] = [
  { id: "c1", name: "מדינת ישראל נ' א' כהן", number: "DEMO-2026-001", pages: 48, args: 20, critical: 4, status: "done", updated: "היום, 14:32", court: "שלום — פלילי", demo: true },
  { id: "c2", name: "מדינת ישראל נ' ר' אברמוב", number: "DEMO-2026-002", pages: 112, args: 37, critical: 6, status: "review", updated: "אתמול, 18:05", court: "מחוזי — פלילי" },
  { id: "c3", name: "פלוני נ' \"מגן\" חברה לביטוח בע\"מ", number: "DEMO-2026-003", pages: 64, args: 29, critical: 2, status: "running", updated: "לפני 12 דקות", court: "שלום — אזרחי" },
  { id: "c4", name: "מדינת ישראל נ' ש' דהן", number: "DEMO-2026-004", pages: 31, args: 18, critical: 1, status: "done", updated: "08.12.2026", court: "שלום — פלילי" },
  { id: "c5", name: "עיריית חוף-ים נ' י' גולן", number: "DEMO-2026-005", pages: 22, args: null, critical: null, status: "queued", updated: "07.12.2026", court: "עניינים מקומיים" },
  { id: "c6", name: "א.ב. נכסים בע\"מ נ' מ' פרץ", number: "DEMO-2026-006", pages: 87, args: 41, critical: 5, status: "done", updated: "02.12.2026", court: "מחוזי — אזרחי" },
];

export const CASE_STATUS: Record<CaseRow["status"], { label: string; cls: string }> = {
  done: { label: "הושלם", cls: "text-verified bg-verified/10 border-verified/25" },
  review: { label: "ממתין לבדיקה אנושית", cls: "text-warn bg-warn/10 border-warn/25" },
  running: { label: "בניתוח", cls: "text-brand bg-brand/10 border-brand/25" },
  queued: { label: "בתור", cls: "text-muted bg-surface-2 border-line" },
};
