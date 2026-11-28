import os
import json
import time
from google import genai
from google.genai import types
from google.genai.errors import APIError

SYSTEM_PROMPT = """אתה מומחה לניתוח טיעונים משפטיים (Argument Mining) בפסקי דין פליליים בישראל ומודל QBAF.
תפקידך לחלץ מטקסט פסק דין את הטיעונים המרכזיים של הצדדים (המערער, המדינה/המשיבה, בית המשפט המחוזי, בית המשפט העליון) ואת קשרי התמיכה (support) והתקיפה (attack) ביניהם.

הנחיות מחייבות:
1. חלץ בין 6 ל-12 טענות מרכזיות, תמציתיות וברורות בעברית.
2. קבע טענה מרכזית אחת (לרוב בקשת המערער, מזהה a1) ושרשר אליה קשרי support ו-attack. הימנע ממעגלים (צור DAG).
3. לכל טענה, צרף ב-evidence.quote_he ציטוט מדויק וקצר (משפט או חלק ממשפט) שמופיע מילה במילה בטקסט המקור, כדי שניתן יהיה להדגיש אותו בממשק.
4. החזר אך ורק אובייקט JSON תקין במבנה הבא:
{
  "case_numbers": ["ע\\"פ ..."],
  "scope_he": "נושא הערעור בקצרה",
  "nodes": [
    {
      "id": "a1",
      "speaker_he": "המערער | המדינה | בית המשפט העליון | בית המשפט המחוזי",
      "claim_he": "ניסוח תמציתי של הטענה",
      "evidence": {
        "quote_he": "ציטוט מדויק מתוך הטקסט"
      }
    }
  ],
  "edges": [
    {
      "source": "a2",
      "target": "a1",
      "type": "support"
    }
  ],
  "outcome": {
    "result_he": "הערעור נדחה / התקבל"
  }
}
"""


def extract_qbaf_from_text(text: str, filename: str = "uploaded_doc") -> dict:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError("משתנה הסביבה GEMINI_API_KEY לא מוגדר בשרת.")

    client = genai.Client(api_key=api_key)
    truncated_text = text[:35000]
    model_name = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

    last_error = None
    for attempt in range(4):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=f"נתח את פסק הדין הבא וחלץ ממנו מודל QBAF:\n\n{truncated_text}",
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    temperature=0.1,
                    response_mime_type="application/json",
                ),
            )
            parsed = json.loads(response.text)
            if not parsed.get("nodes"):
                raise ValueError("מודל השפה לא זיהה טענות במסמך.")

            parsed.setdefault("document_id", filename)
            parsed.setdefault("case_numbers", [filename])
            parsed.setdefault("scope_he", "ניתוח אוטומטי")
            return parsed

        except APIError as e:
            last_error = e
            # ניסיון חוזר רק בשגיאות עומס זמניות (503 / 429)
            if e.code in (503, 429) and attempt < 3:
                time.sleep(2 ** (attempt + 1))  # המתנה של 2, 4, 8 שניות
                continue
            raise

    raise last_error