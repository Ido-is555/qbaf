# ArguLens AI — Mock UI אינטראקטיבי

Mock UI בעברית (RTL) למערכת ניתוח טיעונים משפטיים עם סוכני AI וגרף QBAF.
המטרה: להציג למנחה את המערכת המתוכננת ולגזור ממנה דרישות (פאנל "משוב מנחה" מייצא רשימת דרישות לפי עדיפות).

## קישורים לשיתוף

- **Mock UI מקוון:** https://claude.ai/artifact/TMkBk2vweYBNsYiKYuMzbU
- **תוכנית העבודה (אינטראקטיבית):** https://claude.ai/artifact/XWMU2BRi2vAYGSu4SQhGDt (גרסת Markdown: `docs/WORK_PLAN.md`)

## הרצה

```bash
cd mockup
npm install
npm run dev      # http://localhost:5180
npm run build    # בנייה סטטית לתיקיית dist
npm run share    # קובץ HTML יחיד ב-dist-share לפרסום מקוון
```

## מה מדומה ומה מחושב

| מדומה (נתוני הדגמה) | מחושב מקומית בדפדפן |
|---|---|
| ריצת הסוכנים, הממצאים והלוגים | DF-QuAD: עוצמת כל טיעון והטענה המרכזית |
| חילוץ טענות מקובץ שמעלים | השפעה נגדית (counterfactual) של כל טיעון |
| אחזור ממאגר החוקים והפסיקה (ציטוטים בדיוניים) | תרחישי What-If ושילובי טיעונים |
| תשובות ה-Strategy Agent (טקסט) | ניתוח רגישות Monte Carlo עם seed קבוע |

התיק "מדינת ישראל נ' א' כהן" והאסמכתאות בו **בדיוניים**.

## מצב הצגה

כפתור **"מצב הצגה למרצה"** בתפריט הצד מפעיל סיור מודרך של 11 שלבים (חיצים במקלדת עובדים).

## מבנה

- `src/engine`: מנוע DF-QuAD (פורט TypeScript של `poc/backend/qbaf_engine.py`) ומודל תרחישים
- `src/data`: נתוני התיק, הסוכנים, מאגר הידע והפיצ'רים למשוב
- `src/pages`: 12 המסכים
- `src/components`: גרף (React Flow + dagre), סיור, פאנל משוב, רכיבי UI
