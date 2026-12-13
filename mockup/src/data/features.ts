export type Route = "dashboard" | "cases" | "new" | "agents" | "map" | "evidence" | "knowledge" | "strategy" | "whatif" | "sensitivity" | "report" | "settings";

/** Feature list per screen — used by the "supervisor feedback" panel to derive requirements. */
export const FEATURES: Record<Route, { id: string; label: string }[]> = {
  dashboard: [
    { id: "dash-kpi", label: "מדדי KPI מסכמים" },
    { id: "dash-cases", label: "טבלת תיקים אחרונים" },
    { id: "dash-activity", label: "פיד פעילות סוכנים" },
    { id: "dash-review", label: "תור בדיקה אנושית" },
    { id: "dash-preview", label: "תצוגה מקדימה של גרף" },
  ],
  cases: [
    { id: "cases-table", label: "ניהול תיקים, חיפוש וסינון" },
    { id: "cases-status", label: "סטטוס ניתוח לכל תיק" },
  ],
  new: [
    { id: "new-upload", label: "העלאת PDF / גרירה" },
    { id: "new-meta", label: "מטא-דאטה של התיק (בית משפט, סוג מסמך)" },
    { id: "new-agents", label: "בחירת סוכנים להפעלה" },
    { id: "new-mode", label: "מצבי ניתוח (מהיר / מלא / מעמיק)" },
  ],
  agents: [
    { id: "agents-parallel", label: "הרצת סוכנים מקבילית" },
    { id: "agents-flow", label: "תרשים זרימה חי של ה-Pipeline" },
    { id: "agents-critic", label: "לולאת משוב Critic ← Evidence" },
    { id: "agents-log", label: "יומן פעולות מפורט לכל סוכן" },
    { id: "agents-control", label: "השהיה / המשך / דילוג" },
  ],
  map: [
    { id: "map-graph", label: "גרף QBAF אינטראקטיבי" },
    { id: "map-source", label: "קישור דו-כיווני גרף ↔ טקסט מקור" },
    { id: "map-inspector", label: "מפקח טיעון (ציונים, מקור, סוכן)" },
    { id: "map-filters", label: "סינון תביעה/הגנה/קריטיים" },
    { id: "map-collapse", label: "קיפול ענפים ומעקב נתיב לשורש" },
    { id: "map-edit", label: "עריכה ואישור אנושי של טיעונים" },
  ],
  evidence: [
    { id: "ev-table", label: "טבלת אימות ראיות" },
    { id: "ev-dependency", label: "זיהוי תלות בין מקורות (ספירה כפולה)" },
    { id: "ev-approve", label: "אישור/דחייה אנושיים" },
  ],
  knowledge: [
    { id: "kb-laws", label: "מאגר חקיקה ופסיקה" },
    { id: "kb-link", label: "קישור מקורות משפטיים לטיעונים" },
    { id: "kb-upload", label: "הוספת פסקי דין קיימים למאגר" },
    { id: "kb-eval", label: "השוואת תוצאת המודל להכרעה בפועל" },
  ],
  strategy: [
    { id: "st-chat", label: "שיחה עם Strategy Agent" },
    { id: "st-tools", label: "שקיפות בשימוש הסוכן בכלים" },
    { id: "st-findings", label: "כרטיסי ממצאים עם השפעה מספרית" },
    { id: "st-rank", label: "דירוג השפעת טיעונים" },
  ],
  whatif: [
    { id: "wi-remove", label: "הסרת טיעונים וחישוב מחדש" },
    { id: "wi-sliders", label: "שינוי משקלות בסליידרים" },
    { id: "wi-compare", label: "השוואת גרף מקורי מול משתנה" },
    { id: "wi-save", label: "שמירה והשוואת תרחישים" },
    { id: "wi-hypo", label: "הוספת טיעון היפותטי" },
  ],
  sensitivity: [
    { id: "se-mc", label: "סימולציית Monte Carlo" },
    { id: "se-tornado", label: "תרשים Tornado" },
    { id: "se-explain", label: "פרשנות מילולית בעברית" },
  ],
  report: [
    { id: "rep-summary", label: "דו\"ח מנהלים מסכם" },
    { id: "rep-export", label: "ייצוא PDF / JSON" },
    { id: "rep-limits", label: "פרק מגבלות הניתוח" },
  ],
  settings: [
    { id: "set-semantics", label: "בחירת סמנטיקה (DF-QuAD ואחרות)" },
    { id: "set-base", label: "ציון בסיס ברירת מחדל" },
  ],
};

export const ROUTE_LABEL: Record<Route, string> = {
  dashboard: "סקירה כללית", cases: "התיקים שלי", new: "ניתוח חדש", agents: "מרכז הסוכנים", map: "מפת הטיעונים",
  evidence: "אימות ראיות", knowledge: "מאגר ידע משפטי", strategy: "ניתוח אסטרטגי", whatif: "סימולציות What-If", sensitivity: "ניתוח רגישות",
  report: "דו\"ח מסכם", settings: "הגדרות",
};
