import type { AgentId } from "./case";

export const RUN_TOTAL = 19000;

export interface AgentDef { id: AgentId; name: string; he: string; role: string; color: string; findingsLabel: string }
export const AGENTS: AgentDef[] = [
  { id: "prosecution", name: "Prosecution Agent", he: "סוכן התביעה", role: "חילוץ וניתוח טענות התביעה", color: "#DC2626", findingsLabel: "טענות" },
  { id: "defense", name: "Defense Agent", he: "סוכן ההגנה", role: "חילוץ טענות ההגנה ואיתור חולשות", color: "#2563EB", findingsLabel: "טענות" },
  { id: "evidence", name: "Evidence Agent", he: "סוכן הראיות", role: "אימות ראיות ומקורות מידע", color: "#D97706", findingsLabel: "ראיות" },
  { id: "legal", name: "Legal Knowledge Agent", he: "סוכן הידע המשפטי", role: "איתור חקיקה ופסיקה רלוונטיות מהמאגר", color: "#0891B2", findingsLabel: "מקורות" },
  { id: "critic", name: "Critic Agent", he: "סוכן הביקורת", role: "ביקורת לוגית ובדיקת עקביות", color: "#EA580C", findingsLabel: "ממצאים" },
  { id: "strategy", name: "Strategy Agent", he: "הסוכן האסטרטגי", role: "ניתוח אסטרטגי וביצוע סימולציות", color: "#7C3AED", findingsLabel: "תובנות" },
];

export interface Segment { start: number; end: number; from: number; to: number; task: string; curve: number }
export const SEGMENTS: Record<AgentId, Segment[]> = {
  prosecution: [{ start: 500, end: 6800, from: 0, to: 100, task: "חילוץ טענות התביעה", curve: 0.8 }],
  defense: [{ start: 500, end: 7400, from: 0, to: 100, task: "חילוץ טענות ההגנה", curve: 1.25 }],
  evidence: [
    { start: 500, end: 5600, from: 0, to: 88, task: "איתור ואימות ראיות", curve: 0.65 },
    { start: 11200, end: 12800, from: 88, to: 100, task: "אימות נוסף לבקשת Critic Agent", curve: 1 },
  ],
  legal: [{ start: 500, end: 6200, from: 0, to: 100, task: "אחזור מקורות משפטיים", curve: 1.1 }],
  critic: [{ start: 9600, end: 13600, from: 0, to: 100, task: "בדיקת עקביות לוגית", curve: 1 }],
  strategy: [{ start: 16000, end: 18800, from: 0, to: 100, task: "הרצת סימולציות ודירוג טיעונים", curve: 0.9 }],
};

export interface LogItem { t: number; text: string; findings?: number; kind?: "info" | "warn" | "ok" | "loop" }
export const LOGS: Record<AgentId, LogItem[]> = {
  prosecution: [
    { t: 600, text: "סורק את טענות התביעה בפרקים 1–6" },
    { t: 1900, text: "חולצה הטענה המרכזית: \"הנאשם ביצע את העבירה\"", findings: 1 },
    { t: 3100, text: "מזהה ראיות תומכות: עדות ראייה, מצלמות, טביעת אצבע", findings: 4 },
    { t: 4600, text: "ממפה קשרי תמיכה בין טיעונים", findings: 7 },
    { t: 6800, text: "הושלם — זוהו 9 טענות תביעה", findings: 9, kind: "ok" },
  ],
  defense: [
    { t: 700, text: "מנתח את גרסת ההגנה (פרקים 4–18)" },
    { t: 2400, text: "מזהה טענות נגד לזיהוי: תאורה, מרחק, חשיפה מוקדמת", findings: 3 },
    { t: 4300, text: "בודק סתירות אפשריות — נמצאה סתירה בתיאור הלבוש", findings: 5, kind: "warn" },
    { t: 5900, text: "מחלץ טענת אליבי ונתוני איכון", findings: 7 },
    { t: 7400, text: "הושלם — זוהו 8 טענות הגנה", findings: 8, kind: "ok" },
  ],
  evidence: [
    { t: 600, text: "מאתר עדויות ומסמכים בגוף הכרעת הדין" },
    { t: 2000, text: "מאמת ציטוטים מול טקסט המקור (פס' 7–32)", findings: 5 },
    { t: 3800, text: "מזהה קשרים בין מקורות מידע", findings: 9 },
    { t: 5600, text: "זוהו 11 פריטי ראיה ושתי תלויות אפשריות בין ראיות", findings: 11, kind: "ok" },
    { t: 11200, text: "בקשה מ-Critic Agent: לבדוק עצמאות דו\"ח המשטרה ועדות ע\"ת 2", kind: "loop" },
    { t: 12800, text: "אושר: 3 פריטים מבוססים על מקור משותף (ע\"ת 1)", findings: 11, kind: "warn" },
  ],
  legal: [
    { t: 700, text: "מסווג את סוג ההליך: פלילי — רכוש" },
    { t: 1800, text: "מאחזר חקיקה: חוק העונשין ס' 384, 407(ב)", findings: 2 },
    { t: 3300, text: "מאחזר הלכות: זיהוי עד יחיד, אליבי שנמסר באיחור", findings: 5 },
    { t: 4800, text: "מקשר מקורות נורמטיביים ל-12 טיעונים", findings: 7 },
    { t: 6200, text: "הושלם — 8 מקורות משפטיים קושרו לגרף", findings: 8, kind: "ok" },
  ],
  critic: [
    { t: 9700, text: "בודק תקינות קשרי תמיכה ותקיפה (19 קשרים)" },
    { t: 10500, text: "מזהה טיעונים כפולים — לא נמצאו כפילויות", findings: 0 },
    { t: 11200, text: "חשד לספירה כפולה — נשלחה בקשת אימות ל-Evidence Agent", findings: 1, kind: "loop" },
    { t: 12900, text: "נוסף טיעון: \"דו\"ח המשטרה אינו ראיה עצמאית\"", findings: 2 },
    { t: 13600, text: "הושלם — זוהו 3 קשרים הדורשים בדיקה אנושית", findings: 3, kind: "warn" },
  ],
  strategy: [
    { t: 16100, text: "מחשב השפעה של כל טיעון על הטענה המרכזית" },
    { t: 16900, text: "בודק תרחישים חלופיים (40 סימולציות DF-QuAD)", findings: 1 },
    { t: 17800, text: "מאתר נקודות תורפה במבנה הטיעונים", findings: 3 },
    { t: 18800, text: "הושלם — דורגו 4 טיעונים קריטיים", findings: 4, kind: "ok" },
  ],
};

export interface FeedItem { t: number; text: string; agent?: AgentId; kind?: "info" | "warn" | "ok" | "loop" | "math" }
export const FEED: FeedItem[] = [
  { t: 0, text: "המסמך נטען בהצלחה — 48 עמודים, 36 פסקאות", kind: "ok" },
  { t: 500, text: "ארבעה סוכנים החלו לעבוד במקביל", kind: "info" },
  { t: 1800, text: "אוחזרו סעיפי חקיקה רלוונטיים ממאגר הידע", agent: "legal" },
  { t: 1900, text: "זוהתה הטענה המרכזית בתיק", agent: "prosecution" },
  { t: 3100, text: "זוהו טענות תביעה ראשונות", agent: "prosecution" },
  { t: 4300, text: "זוהתה סתירה אפשרית בעדות ע\"ת 1 (עמ' 4, פס' 9)", agent: "defense", kind: "warn" },
  { t: 5600, text: "אותרו 11 פריטי ראיה", agent: "evidence", kind: "ok" },
  { t: 6200, text: "8 מקורות משפטיים קושרו לטיעונים", agent: "legal", kind: "ok" },
  { t: 7400, text: "הסוכנים המקבילים סיימו — מתחיל איחוד", kind: "info" },
  { t: 8600, text: "הושלם איחוד הטיעונים לגרף משותף (20 צמתים, 19 קשרים)", kind: "ok" },
  { t: 9600, text: "Critic Agent החל בבדיקת עקביות", agent: "critic" },
  { t: 11200, text: "נשלחה בקשת אימות נוספת ל-Evidence Agent", agent: "critic", kind: "loop" },
  { t: 12800, text: "אושרה תלות: 3 פריטים נשענים על מקור יחיד", agent: "evidence", kind: "warn" },
  { t: 14200, text: "נבנה מודל QBAF — 8 קשרי תמיכה, 11 קשרי תקיפה", kind: "math" },
  { t: 15600, text: "הושלם חישוב DF-QuAD (סדר טופולוגי, גרף אציקלי)", kind: "math" },
  { t: 16100, text: "Strategy Agent החל בהרצת סימולציות", agent: "strategy" },
  { t: 18800, text: "הניתוח הסתיים בהצלחה", kind: "ok" },
];

export type StageId = "doc" | "parallel" | "graph" | "critic" | "qbaf" | "strategy" | "results";
export const STAGES: { id: StageId; label: string; sub: string; start: number; end: number }[] = [
  { id: "doc", label: "מסמך", sub: "קליטה ופירוק", start: 0, end: 500 },
  { id: "parallel", label: "סוכנים מקבילים", sub: "תביעה · הגנה · ראיות · ידע משפטי", start: 500, end: 7400 },
  { id: "graph", label: "גרף משותף", sub: "איחוד טיעונים", start: 7400, end: 9600 },
  { id: "critic", label: "Critic", sub: "ביקורת + לולאת אימות", start: 9600, end: 13600 },
  { id: "qbaf", label: "QBAF Engine", sub: "DF-QuAD", start: 13600, end: 16000 },
  { id: "strategy", label: "Strategy Agent", sub: "סימולציות", start: 16000, end: 18800 },
  { id: "results", label: "תוצאות", sub: "דו\"ח ממצאים", start: 18800, end: 1e9 },
];

export function segProgress(seg: Segment, t: number) {
  if (t <= seg.start) return seg.from;
  if (t >= seg.end) return seg.to;
  const x = (t - seg.start) / (seg.end - seg.start);
  const eased = Math.pow(x, seg.curve);
  const wobble = Math.sin(x * 9 + seg.start) * 0.025 * (1 - x) * x * 4;
  return seg.from + (seg.to - seg.from) * Math.min(1, Math.max(0, eased + wobble));
}

export function agentState(id: AgentId, t: number) {
  const segs = SEGMENTS[id];
  let progress = 0;
  let status: "idle" | "running" | "waiting" | "done" = "idle";
  let task = "ממתין להפעלה";
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (t < s.start) {
      if (i > 0) { status = "waiting"; task = "ממתין — שלב ראשון הושלם"; }
      break;
    }
    progress = segProgress(s, t);
    if (t < s.end) { status = "running"; task = s.task; break; }
    status = i === segs.length - 1 ? "done" : "waiting";
    task = i === segs.length - 1 ? "הושלם" : "ממתין — שלב ראשון הושלם";
  }
  const logs = LOGS[id].filter((l) => l.t <= t);
  const last = [...logs].reverse().find((l) => l.findings !== undefined);
  if (status === "running" && logs.length) task = logs[logs.length - 1].text;
  const first = segs[0].start;
  const lastEnd = segs[segs.length - 1].end;
  const elapsed = t <= first ? 0 : Math.min(t, lastEnd) - first;
  return { progress, status, task, logs, findings: last?.findings ?? 0, elapsed };
}
