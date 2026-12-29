# פורמט הנתונים בין החילוץ, המנוע והממשק

קבצים לדוגמה בתיקייה `examples` (המקרה בדיוני):

- `sample_ruling.txt`: טקסט המקור
- `sample_input.json`: מה שהמנוע מצפה לקבל מהחילוץ
- `sample_response.json`: מה שהממשק מקבל. אפשר לבנות מולו את הגרף ואת הסיכום בלי שרת ובלי מפתח.

## החילוץ (עידו)

הפורמט הוא זה של ה-POC, עם שלושה שדות חדשים: `root_id`, `side`, `strength_level`.

החילוץ הוא שרת נפרד. `/api/analyze` שולח אליו `POST /extract` עם `{id, text}`, ומעביר את התשובה למנוע. הכתובת נקבעת במשתנה הסביבה `EXTRACTOR_URL`, וברירת המחדל היא `http://localhost:8001`. מפתח Gemini נדרש רק בשרת החילוץ.

```json
{
  "root_id": "a1",
  "nodes": [
    {
      "id": "a2",
      "side": "plaintiff",
      "speaker_he": "התובע",
      "claim_he": "הנתבע סטה מנתיבו",
      "strength_level": "medium",
      "evidence": { "quote_he": "ציטוט מדויק מהמסמך" }
    }
  ],
  "edges": [{ "source": "a2", "target": "a1", "type": "support" }]
}
```

| שדה | חובה | הסבר |
|---|---|---|
| `id` | כן | ייחודי לכל טענה |
| `side` | כן | `plaintiff` או `defendant`. אם חסר, המנוע מנסה להבין מ-`speaker_he` |
| `root_id` | כן | הטענה המרכזית. אם חסר, המנוע בוחר ומוסיף אזהרה |
| `type` | כן | `support` או `attack` |
| `evidence.quote_he` | כן | מילה במילה מהמסמך |
| `strength_level` | לא | `weak`, `medium` או `strong`. נחוץ רק להשוואה מול משקל אחיד |

**כיוון הקשר:** `source` היא הטענה שתומכת או תוקפת, ו-`target` היא הטענה שמושפעת. אין קשרים שיוצאים מהטענה המרכזית.

טענות של בית המשפט לא אמורות להופיע. אם הן מופיעות, הן נכנסות לחישוב ומסומנות ב-`court_claim`.

## הממשק (אלן)

1. `POST /api/analyze` עם `{filename, text}` מחזיר `{qbaf, summary}`. מציגים את `qbaf.nodes` לאישור, עוד לפני הגרף.
2. אחרי שהמשתמש אישר, `POST /api/evaluate`:

```json
{ "qbaf": "ה-qbaf שהתקבל, עם התיקונים", "source_text": "טקסט המסמך", "removed_ids": ["a7"] }
```

מחזיר שוב `{qbaf, summary}`, והפעם לגרף ולמסך הסיכום. אין כאן קריאה למודל השפה. טענות שהמשתמש מחק שולחים ב-`removed_ids`, והקשרים שלהן מוסרים לבד.

שגיאה חוזרת כ-`{detail}` עם הסבר בעברית: 403 אם הטקסט לא אושר לשימוש במודל (`model_input.py`), 422 אם אי אפשר לבנות גרף, 502 אם החילוץ נכשל.

### לכל טענה ב-`qbaf.nodes`

| שדה | הסבר |
|---|---|
| `base_score`, `final_score` | ציון הבסיס והעוצמה, בין 0 ל-1 |
| `is_root` | הטענה המרכזית |
| `evidence.quote_status` | `found`, `not_found`, `missing` או `not_checked` |
| `evidence.start`, `evidence.end` | מיקום הציטוט: `text.slice(start, end)`. קיים רק ב-`found` |
| `unclear_reasons` | למה הטענה לא חד-משמעית. ריק אם היא תקינה |

לכל קשר יש `id`, `source`, `target`, `type`.

### מסך הסיכום, מתוך `summary`

| שדה | הסבר |
|---|---|
| `root_strength` | עוצמת הטענה המרכזית. **זו לא הסתברות לזכייה** |
| `leaning`, `leaning_he` | 0.55 ומעלה לתובע, 0.45 ומטה לנתבע, ביניהם לא מכריע |
| `counts` | מספר הטענות לפי צד, ומספר הקשרים לפי סוג |
| `top_influential` | עד שלוש הטענות שהסרתן משנה הכי הרבה. `effect` חיובי מחזק את הטענה המרכזית ושלילי מחליש אותה. `flips_leaning`: בלי הטענה הנטייה משתנה |
| `top_is_tied` | יש עוד טענות עם אותה השפעה כמו השלישית, ולכן כדאי להציג יותר משלוש מתוך `influence` |
| `influence` | כל הטענות לפי גודל ההשפעה |
| `unclear` | טענות לא חד-משמעיות: `quote_not_found`, `quote_missing`, `balanced` |
| `issues` | בעיות בפלט החילוץ, עם `message_he`, `severity` (`error` או `warning`) ו-`node_ids` |
| `weights.comparison` | התוצאה עם 0.5 לכולן מול שלוש רמות. `null` אם לא נשלח `strength_level` |

## המאגר המקומי

פסקי הדין, מצב האישור שלהם, התיוגים והניתוחים נשמרים בקובץ SQLite אחד, `data/arguegraph.db`. הקובץ אינו עולה ל-Git. אפשר לשנות את מיקומו במשתנה הסביבה `ARGUEGRAPH_DB`.

| קריאה | מה חוזר |
|---|---|
| `GET /api/cases` | רשימת פסקי הדין, בלי הטקסטים. `can_analyze` אומר אם פסק הדין אושר לניתוח, ו-`reason` מסביר מה חסר |
| `GET /api/cases/{id}/text` | `{filename, text}` של פסק דין מאושר בלבד. אחרת 403 |
| `GET /api/analyses` | הניתוחים השמורים, מהחדש לישן |
| `GET /api/analyses/{id}` | `{filename, source_text, created_at, reviewed_at, result}`, כאשר `result` הוא `{qbaf, summary, analysis_id}` |

`/api/analyze` שומר כל ניתוח ומוסיף לתשובה `analysis_id`. אם השמירה נכשלה, התוצאה חוזרת בלי השדה הזה. כששולחים את `analysis_id` ל-`/api/evaluate`, הגרף שנסקר מחליף את הגרסה השמורה.

האישור לניתוח אינו נקבע במאגר: הוא נבדק ב-`model_input.py`, גם אם בקובצי הדאטה סט מסומן שהמסמך אושר.

## משקלי הבסיס

`/api/evaluate` מקבל `weights`:

- `uniform` (ברירת המחדל): 0.5 לכל הטענות. נקודת ייחוס ניסויית.
- `levels`: חלש 0.3, בינוני 0.5, חזק 0.7. הטענה המרכזית נשארת 0.5. **הערכים זמניים וטרם סוכמו בצוות.** משנים אותם ב-`STRENGTH_LEVELS` שב-`qbaf_analysis.py`.
- `given`: לפי `base_score` שבקלט. כך נטען קובץ JSON מתויג ב-`/api/upload`.

## בדיקות

מתוך `poc/backend`:

```
pip install -r requirements.txt pytest httpx
python -m pytest
```

אחרי שינוי במנוע שמשנה את הפלט: `python examples/build_response.py`.
