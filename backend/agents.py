import os
import random
import time
from pathlib import Path
from typing import TypeVar

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel

from schemas import (
    Evidence,
    ExtractionOutput,
    Node,
    RawClaim,
    RawClaimsList,
    RelationsResult,
    Side,
)

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env")

DEFAULT_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "").strip()
CANDIDATE_MODELS = [DEFAULT_MODEL] + (
    [FALLBACK_MODEL] if FALLBACK_MODEL and FALLBACK_MODEL != DEFAULT_MODEL else []
)
RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}

T = TypeVar("T", bound=BaseModel)

_client: genai.Client | None = None


def get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    return _client


def _is_retryable_error(exc: Exception) -> bool:
    code = getattr(exc, "code", None)
    if code in RETRYABLE_STATUS_CODES:
        return True
    msg = str(exc)
    return any(
        token in msg
        for token in ("503", "429", "UNAVAILABLE", "RESOURCE_EXHAUSTED")
    )


def _call_llm_structured(
    prompt: str,
    response_schema: type[T],
    max_attempts: int = 4,
    base_delay: float = 2.0,
) -> T:
    client = get_client()
    last_error: Exception | None = None

    for model_name in CANDIDATE_MODELS:
        for attempt in range(1, max_attempts + 1):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config={
                        "response_mime_type": "application/json",
                        "response_schema": response_schema,
                        "temperature": 0.0,
                    },
                )
                return response_schema.model_validate_json(response.text)
            except Exception as exc:
                last_error = exc
                if not _is_retryable_error(exc):
                    raise
                if attempt < max_attempts:
                    wait = base_delay * (2 ** (attempt - 1)) + random.uniform(0, 1)
                    print(
                        f"[Retry] {model_name} hit temporary error "
                        f"(attempt {attempt}/{max_attempts}). Waiting {wait:.1f}s..."
                    )
                    time.sleep(wait)
                else:
                    print(
                        f"[Retry] {model_name} failed after {max_attempts} attempts."
                    )

    if last_error is not None:
        raise last_error
    raise RuntimeError("No candidate models configured")


def _build_side_prompt(text: str, side: Side) -> str:
    if side == "plaintiff":
        target_desc = (
            "התובע / התובעת / התובעים "
            "(כולל עדים, בני משפחה, שמאים וראיות מטעם צד התביעה)"
        )
        other_desc = "הנתבע / הנתבעת / הנתבעים"
        examples_of_role = "התובע, התובעת, אשת התובע, שמאי התובע"
    else:
        target_desc = (
            "הנתבע / הנתבעת / הנתבעים "
            "(כולל עדים, נציגי ביטוח וראיות מטעם צד ההגנה; "
            "כאשר מופיעים מספר נתבעים עם קו הגנה משותף, כלול את טענותיהם כאן)"
        )
        other_desc = "התובע / התובעת / התובעים"
        examples_of_role = "הנתבע, הנתבעת, הנתבעים, עד מטעם הנתבע"

    return f"""אתה מומחה לכריית טיעונים משפטיים בעברית מתוך תביעות קטנות בנושאי נזקי רכוש ותאונות דרכים.

המשימה שלך: חלץ **אך ורק** את הטענות, הנימוקים, ההודאות, ההסתייגויות, ההכחשות והראיות של הצד הבא:
{target_desc}

כללים מחייבים:
1. אל תכלול בשום אופן טענות של הצד השני ({other_desc}), גם אם הן מופיעות באותה פסקה.
2. החרגת דברי בית המשפט וממצאים לא משויכים:
   - אל תחלץ הכרעות, מסקנות שיפוטיות, תיאורים פרוצדורליים של ניהול הדיון (כגון קביעת מועד דיון או אישור השלמת מסמכים) או הערות כלליות של השופט על היעדר עדים.
   - אל תחלץ ממצאים עובדתיים או תיאורי ראיות של בית המשפט שאינם משויכים לצד מסוים (למשל משפטים המתחילים ב"מן התמונות עולה כי", "ניתן להבחין", "עיון בחוות הדעת מלמד", או "אין חולק כי" ללא ייחוס מפורש לטענת/עדות צד).
   - אם הטקסט מסכם טענה של צד בניסוח שיפוטי-הערכתי (למשל "טענות קשות שלפיהן מדובר בניסיון הונאה"), הסר את שם התואר השיפוטי מנוסח claim_he ונסח רק את הטענה עצמה באופן ניטרלי.
3. מניעת כפילויות ואיחוד טענות חוזרות (חובה):
   - קרא את כל המסמך לפני החילוץ, וזהה את הטענות הייחודיות בלבד.
   - **אל תפצל ואל תשכפל טענה או הכחשה שחוזרת על עצמה** במקומות שונים במסמך (למשל הכחשה כללית בכתב ההגנה, ואז חזרה עליה בדיון, ואז חזרה עליה בשיחת טלפון או בתמלול). טענת ההכחשה של צד צריכה להופיע כצומת **אחד בלבד** עם הציטוט הברור והממוקד ביותר.
   - חלץ ראיה (כגון רישום שיחה, תמלול/החסן נייד, תמונות, סרטון, חוות דעת שמאי) כטענה נפרדת רק אם היא מוסיפה **פרט ראייתי חדש ומובחן** ולא רק חוזרת מילולית על אותה טענה או הכחשה.
4. טענות אטומיות, הודאה מול הסתייגות ודרישות תשלום:
   - אם צד מודה בעובדה אחת ומסייג אותה באותו משפט (למשל: "אישרה בעדותה כי אירע 'מפגש' בין כלי הרכב, כאשר לשיטתה מדובר היה בנגיעה קלה בלבד"), חובה לפצל לשתי טענות נפרדות: אחת להודאה ואחת להסתייגות.
   - עבור צד התביעה: ודא שטענת הליבה משקפת את הנזק הנטען או את האחריות לתאונה ולנזק (למשל "בעקבות התאונה נגרמו נזקי רכוש לרכב התובעת" או "האחריות לתאונה ולנזק מוטלת על הנתבע") כשהם מופיעים בטקסט — ולא רק משפט טכני על סכום התביעה.
   - סכומי תביעה, שכר טרחת שמאי, הפסד ימי עבודה, הוצאות משפט, עוגמת נפש או דרישות תשלום אינם ראיה לאחריות; אם יש צורך לכלול דרישת סעד, נסח אותה במפורש כדרישת תשלום/החזר ולא כראיה התומכת באחריות.
5. בשדה speaker_he רשום את תפקיד הדובר בעברית כפי שמשתמע מהטקסט (למשל: {examples_of_role}).
6. בשדה quote_he — **כיסוי מלא של הטענה ודיוק מילה במילה**:
   - **כל פרט, עובדה, מסמך, מספר, שעה או פעולה שכתובים ב-claim_he חייבים להופיע במפורש בתוך quote_he.** אם כתבת ב-claim_he פרט מהמשפט שליד, הרחב את quote_he כך שיכלול ברציפות גם את המשפט הזה — או השמט את הפרט מ-claim_he.
   - אל תאחד לטענה אחת פרטים משני חלקים שאינם רציפים בטקסט.
   - העתק רצף תווים **רציף, מדויק מילה במילה ותו בתו** מתוך הטקסט המקורי:
     - אסור לקצר או לחבר משפטים עם "..." (שלוש נקודות).
     - אסור לתקן שגיאות כתיב, פיסוק או כינויי גוף (אל תחליף "הוא" ב"הנתבע" ואל תשנה מילים).
     - אסור לשנות או למחוק סוגריים מרובעים כגון [התובע] או [רכב A].
     - השתמש באותיות עבריות זהות למקור בלבד (ללא החלפה באותיות זרות דומות כמו אותיות בערבית).
   - כאשר מפצלים משפט להודאה ולהסתייגות, צטט את הקטע הרציף הרלוונטי או את המשפט הרציף המלא שמכסה את כל הטענה.
7. בשדה strength_level סווג לפי חוזק הראיות שבטקסט:
   - "strong": טענה המגובה בראיה אובייקטיבית או מקצועית (סרטון, תמונות מתועדות, רישום שיחה, חוות דעת שמאי, חשבונית/קבלה, הודאה מפורשת).
   - "medium": טענת ליבה סבירה, עדות ישירה מפורטת, או תיאור עובדתי סטנדרטי.
   - "weak": הכחשה כללית ללא ביסוס, השערה, עדות שמיעה או טענה שולית ללא ראיה תומכת.

טקסט המקור:
{text}"""


def extract_side_claims(text: str, side: Side) -> list[RawClaim]:
    prompt = _build_side_prompt(text, side)
    parsed = _call_llm_structured(prompt, RawClaimsList)
    return parsed.claims


def extract_plaintiff(text: str) -> list[RawClaim]:
    return extract_side_claims(text, "plaintiff")


def extract_defendant(text: str) -> list[RawClaim]:
    return extract_side_claims(text, "defendant")


def build_nodes(
    plaintiff_claims: list[RawClaim],
    defendant_claims: list[RawClaim],
) -> list[Node]:
    nodes: list[Node] = []
    counter = 1

    for side, raw_claims in (
        ("plaintiff", plaintiff_claims),
        ("defendant", defendant_claims),
    ):
        for raw in raw_claims:
            nodes.append(
                Node(
                    id=f"a{counter}",
                    side=side,
                    speaker_he=raw.speaker_he.strip(),
                    claim_he=raw.claim_he.strip(),
                    strength_level=raw.strength_level,
                    evidence=Evidence(quote_he=raw.quote_he.strip()),
                )
            )
            counter += 1

    return nodes


def _format_nodes_for_prompt(nodes: list[Node]) -> str:
    lines: list[str] = []
    for node in nodes:
        lines.append(
            f"- {node.id} | side={node.side} | speaker={node.speaker_he} | "
            f"claim={node.claim_he} | quote={node.evidence.quote_he}"
        )
    return "\n".join(lines)


def _build_relations_prompt(nodes: list[Node]) -> str:
    nodes_text = _format_nodes_for_prompt(nodes)
    return f"""אתה מומחה למידול ויכוחים משפטיים בפורמט QBAF (Quantitative Bipolar Argumentation Framework).

לפניך רשימת הטענות שחולצו מתוך תיק תביעה קטנה (תובע מול נתבע):
{nodes_text}

המשימה שלך: בנה גרף טיעונים מכוון ללא מעגלים (DAG) והחזר את שלושת השדות הבאים:
1. scope_he: תיאור קצר ותמציתי של נושא התביעה בעברית (למשל: "פיצוי על נזקי רכוש בתאונת דרכים").
2. root_id: מזהה הטענה המייצגת את **לב המחלוקת האמיתית** בין הצדדים (מצד plaintiff):
   - **אל תבחר** משפט טכני על סכום התביעה הכולל (למשל "תביעת נזיקין בסך 10,528 ש\"ח") או פתיחה פרוצדורלית.
   - אם המחלוקת היא על האחריות לתאונה ועל החובה לפצות, בחר בטענה שמתארת שהנתבע אחראי לתאונה ולנזק.
   - אם עצם המגע אינו שנוי במחלוקת והמחלוקת היא על הקשר הסיבתי לנזק או היקפו, בחר בטענה שלפיה התאונה גרמה לנזק הנתבע (ולא רק שעצם המגע התרחש).
3. edges: רשימת קשרים לוגיים בין הטענות.

כללים מחייבים לכיוון הקשתות ולמבנה הגרף:
1. כיוון החץ הוא תמיד **מהטענה המשפיעה (source) אל הטענה המושפעת (target)**:
   - תמיכה (support): ראיה או נימוק שמחזקים טענה -> source="הראיה", target="הטענה המחוזקת", type="support".
   - תקיפה (attack): הכחשה, סתירה או סייג שמחלישים טענה -> source="הטענה הסותרת", target="הטענה המותקפת", type="attack".
   - תקיפת-נגד (attack): הפרכה של התובע לטענת הגנה יוצאת **מההפרכה אל טענת ההגנה** (ולא להפך).
2. הודאות מול הסתייגויות:
   - הודאה של הנתבע בעובדה שתואמת לטענה של התובע (למשל הודאה שהיה מגע פיזי בין הרכבים) היא **support** לטענה העובדתית המתאימה — **אסור** לסמן אותה כ-attack.
   - רק ההסתייגות של הנתבע (למשל "נגיעה קלה בלבד") תוקפת (attack) את טענת גרימת הנזק או האחריות.
3. דרישות תשלום וסכומים אינם ראיה:
   - דרישת תשלום, פירוט סכומי התביעה, שכר טרחה (שכ"ט שמאי), הפסד ימי עבודה, עוגמת נפש או הוצאות משפט אינם מוכיחים שהתאונה התרחשה או שהנתבע אחראי.
   - **אסור** לחבר דרישת תשלום כ-support ל-root_id או לטענת אחריות/תאונה. אם אין טענה ספציפית שתוקפת את הסכום, השאר את דרישת התשלום לא מחוברת.
   - חוות דעת שמאי המתארת נזק פיזי או קשר סיבתי (ולא רק תביעת שכ"ט/הוצאות) יכולה להתחבר לטענת הנזק הרלוונטית.
4. מניעת ספירה כפולה (Double Counting):
   - אם למרות הסינון מופיעות ברשימה שתי טענות או יותר מאותו צד שחוזרות על אותה הכחשה או אותו נימוק ללא עובדה חדשה, חבר קשת **רק מהטענה האחת הברורה/החזקה ביותר** מביניהן — אל תחבר עותקים חוזרים במקביל אל אותה מטרה (משום שב-DF-QuAD כל קשת נספרת בנפרד ומעוותת את הציון).
5. **אל תכריח חיבור לשורש (root_id):**
   - חבר כל טענה רק לטענה שיש לה עליה השפעה לוגית ישירה וברורה.
   - מותר ואף עדיף להשאיר טענה (או טענת רקע/דרישת תשלום/עותק חוזר) לא מחוברת בגרף, מאשר להמציא קשר מלאכותי אל root_id.
6. הטענה הראשית (root_id) נמצאת בקודקוד הגרף: אל תוציא ממנה חצים (root_id לא יופיע כ-source).
7. **אסור ליצור מעגלים (DAG):** אם יש מסלול מ-a אל b, אסור שיהיה מסלול חוזר מ-b אל a (גם לא דרך טענות אחרות).
8. השתמש אך ורק במזהים שקיימים ברשימה למעלה. אסור קשר עצמי (source == target) ואסור לשכפל אותו זוג (source, target) פעמיים."""


def extract_relations(nodes: list[Node]) -> RelationsResult:
    prompt = _build_relations_prompt(nodes)
    return _call_llm_structured(prompt, RelationsResult)


def build_extraction_output(
    document_id: str,
    nodes: list[Node],
    relations_result: RelationsResult,
    case_numbers: list[str] | None = None,
) -> ExtractionOutput:
    return ExtractionOutput(
        document_id=document_id,
        case_numbers=case_numbers or [],
        scope_he=relations_result.scope_he.strip(),
        root_id=relations_result.root_id.strip(),
        nodes=nodes,
        edges=relations_result.edges,
    )