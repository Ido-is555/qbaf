import json
from pathlib import Path

from schemas import Edge, ExtractionOutput
from validator import validate_extraction

BACKEND_DIR = Path(__file__).resolve().parent
OUTPUTS_DIR = BACKEND_DIR / "outputs"


def _load_pair(doc_id: str) -> tuple[ExtractionOutput, str]:
    out_path = OUTPUTS_DIR / f"{doc_id}.json"
    txt_path = OUTPUTS_DIR / f"{doc_id}.txt"
    out = ExtractionOutput(**json.loads(out_path.read_text(encoding="utf-8")))
    with txt_path.open("r", encoding="utf-8", newline="") as f:
        text = f.read()
    return out, text


def _save_and_verify(doc_id: str, out: ExtractionOutput, text: str) -> None:
    cleaned, report = validate_extraction(out, text)
    out_path = OUTPUTS_DIR / f"{doc_id}.json"
    rep_path = OUTPUTS_DIR / f"{doc_id}_report.json"

    out_path.write_text(
        json.dumps(cleaned.model_dump(), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    rep_path.write_text(
        json.dumps(report.model_dump(), ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    mismatches = [
        n.id for n in cleaned.nodes if n.evidence.quote_he not in text
    ]
    print(
        f"[{doc_id}] root={cleaned.root_id} | nodes={report.total_nodes} | "
        f"edges={len(cleaned.edges)} | exact={report.exact_quote_matches} | "
        f"fixed_ws={report.whitespace_fixed_quotes} | fixed_ch={report.char_fixed_quotes} | "
        f"unmatched={report.unmatched_quote_ids} | txt_mismatches={mismatches} | "
        f"cycles_removed={report.cycle_edges_removed}"
    )


def patch_d09() -> None:
    out, text = _load_pair("AG-D09")
    quote_fixes = {
        "a2": 'לכתב התביעה צריף התובע חשבונית תיקון על סך 2,584 ₪ כולל מע"מ; חוו"ד שמאי; חשבונית שכ"ט שמאי ע"ס 600 ₪; וכן תבע התובע עגמת נפש והוצאות, ובסה"כ 5,000 ₪.',
        "a5": 'בדיון הוסיף התובע שהחנה את הסקודה בשעה 15:08 דקות. אשתו המתינה לו במסעדה סמוכה בזמן שפנה לביה"ד לעבודה הסמוך. אשתו הודיעה לו שחנו מאחוריו. הוא שב לסקודה, ראה את המונית ואת הפגיעה והשאיר פתק.',
        "a6": "התובע הציג צילום של הפתק במכשיר הנייד. הפתק צולם בשעה 15:43 אך התובע טען שהשעה הזו לא מדויקת. עוד טען התובע שהמונית חנתה באזור פריקה וטעינה האסור לחניה.",
        "a7": "הוא אישר שלא היה לו ביטוח באותו העת, אך לדעתו זה לא קשור. התובע טען כי זה מלמד שאין לקבל את דבריו שהוא שומר על רכבו.",
        "a8": '''התובע הגיש לתיק ראיות נוספות גם מצדו. בין היתר: קבלת תיקון; חוו"ד שמאי; התכתבות דוא"ל עם השמאי לפיה "למשרדי הוצגו תמונות על ידך של רכב צד ג\' אשר לטענתך פגע בך ומתוכן עולה סימני פגיעה קלים בלוחית רישוי. לשאלתך לעניין התכנות חפיפת נזקים – יש לבדוק חפיפת גבהים. במידה ויש חפיפה, יש היתכנות לפגיעת פגוש מול פגוש אך לא ניתן לקבוע את עוצמת הפגיעה"; תכתובת וואטסאפ עם הנתבע, בהם התובע טוען כנגדו שפגע בסקודה והנתבע מכחיש;''',
        "a9": 'תמלול שיחה עם התובע בה התובע טוען כנגד הנתבע שהוא פגע בו, הנתבע מכחיש. הנתבע אומר שיש לו סרטון מהמצלמה או חיווי על פגיעה. התובע אומר "רואים במצלמה שלי, על המספר שלך יש שפשוף" הנתבע משיב "אם יש לי שפשוף על האוטו שלך אני אתן לך מה שאתה רוצה" כנגד טענת חיווי הפגיעה, התובע אומר שאם הפגיעה היא בלוחית הרישוי ולא בפגוש לא ידלק במונית חיווי על פגיעה;',
        "a17": "בסרטון אחר נראה הנתבע מצלם את הסקודה מלפנים (בשעה 15:29). הנתבע זיהה עצמו בסרטון.",
    }
    claim_fixes = {
        "a6": "התובע הציג צילום של הפתק במכשיר הנייד וטען כי שעת הצילום 15:43 אינה מדויקת, וכן טען שהמונית חנתה באזור פריקה וטעינה האסור לחניה",
    }

    new_nodes = []
    for node in out.nodes:
        updates = {}
        if node.id in quote_fixes:
            updates["evidence"] = node.evidence.model_copy(
                update={"quote_he": quote_fixes[node.id]}
            )
        if node.id in claim_fixes:
            updates["claim_he"] = claim_fixes[node.id]
        new_nodes.append(node.model_copy(update=updates) if updates else node)

    _save_and_verify("AG-D09", out.model_copy(update={"nodes": new_nodes}), text)


def patch_d08() -> None:
    out, text = _load_pair("AG-D08")
    new_nodes = [
        node.model_copy(
            update={
                "claim_he": (
                    "אביה של התובעת העיד שלאחר קבלת הצעות המחיר ולאחר בדיקת שמאי, "
                    "נאמר לו במפורש כי הפגיעה בדלת תא המטען אינה קשורה לתאונה, "
                    "ולכן לא נכללה בחוות דעת השמאי ואף לא נתבעה במסגרת ההליך"
                )
            }
        )
        if node.id == "a3"
        else node
        for node in out.nodes
    ]
    new_edges = [
        Edge(source="a2", target="a1", type="support"),
        Edge(source="a5", target="a1", type="support"),
        Edge(source="a6", target="a1", type="attack"),
        Edge(source="a8", target="a1", type="attack"),
        Edge(source="a9", target="a1", type="attack"),
        Edge(source="a13", target="a8", type="support"),
        Edge(source="a3", target="a8", type="attack"),
        Edge(source="a3", target="a13", type="attack"),
    ]
    _save_and_verify(
        "AG-D08",
        out.model_copy(update={"nodes": new_nodes, "edges": new_edges}),
        text,
    )


if __name__ == "__main__":
    patch_d08()
    patch_d09()