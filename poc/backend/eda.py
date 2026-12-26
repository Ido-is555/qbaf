import csv
import re
from collections import Counter
from statistics import mean, median

from dataset import DATA, inventory, read_manifest
from annotation import progress

DIRECTIONAL = re.compile(r"[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]")
REASONING = r"דיון והכרעה|דיון|הכרעה|נימוקים|נימוקי ההחלטה"
DECISION = r"סוף דבר|סיכום והכרעה|התוצאה|סיכום|החלטה"
HEADINGS = re.compile(
    rf"(?:{REASONING}|{DECISION}|פסק דין|רקע(?: עובדתי)?|טענות (?:הצדדים|התובעת?|הנתבעת?))"
)
METRICS = {
    "characters": "תווים",
    "words": "מילים",
    "lines": "שורות",
    "paragraphs": "פסקאות",
    "empty_lines": "שורות ריקות",
    "repeated_whitespace": "רצפי רווחים כפולים",
    "directional_characters": "תווי כיווניות",
    "hebrew_percentage": "אחוז אותיות עבריות מכלל האותיות",
    "duplicate_paragraphs": "חזרות על פסקאות",
    "potential_headers": "כותרות עמוד אפשריות",
    "potential_footers": "תחתיות עמוד אפשריות",
    "potential_headings": "כותרות סעיפים אפשריות",
    "joined_punctuation": "סימני סיום צמודים לאות עברית",
}
FLAGS = {
    "has_reasoning": "סימנים לנימוקים",
    "has_decision": "סימנים להכרעה סופית",
    "potential_duplicate": "חשד לכפילות מסמך",
    "exceeds_35000": "חריגה מ־35,000 תווים",
}


def page_markers(text: str) -> tuple[int, int]:
    pages = [page.strip().splitlines() for page in text.split("\f") if page.strip()]
    headers = Counter(page[0].strip() for page in pages)
    footers = Counter(page[-1].strip() for page in pages)
    page_number = r"(?:עמוד\s+)?\d+\s*(?:מתוך|/)\s*\d+"
    return (
        sum(count for count in headers.values() if count > 1),
        sum(count for line, count in footers.items() if count > 1 or re.fullmatch(page_number, line)),
    )


def analyze_text(text: str) -> dict:
    lines = text.splitlines()
    line_text = text.replace("\r\n", "\n").replace("\r", "\n")
    blocks = re.split(r"\n[ \t]*\n|\f", line_text)
    paragraphs = [" ".join(p.split()) for p in blocks if p.strip()]
    letters = sum(c.isalpha() for c in text)
    hebrew = sum("א" <= c <= "ת" for c in text)
    headers, footers = page_markers(text)
    labels = [
        re.sub(r"^\d+[.)]\s*", "", DIRECTIONAL.sub("", line).strip(" \t:-"))
        for line in lines
    ]
    headings = [line for line in labels if HEADINGS.fullmatch(line)]
    discussion = text.find("דיון והכרעה")
    reasoning = re.search(r"לאחר ש(?:עיינתי|שמעתי)|שוכנעתי כי", text)
    decision = re.search(r"סוף דבר|התביעה (?:מתקבלת|נדחית)|אני מחייב|אני (?:מקבל|דוחה) את התביעה", text)
    return {
        "characters": len(text),
        "words": len(text.split()),
        "lines": len(lines),
        "paragraphs": len(paragraphs),
        "empty_lines": sum(not line.strip() for line in lines),
        "repeated_whitespace": sum(len(re.findall(r"[^\S\r\n]{2,}", line)) for line in lines),
        "directional_characters": len(DIRECTIONAL.findall(text)),
        "hebrew_percentage": round(100 * hebrew / letters, 2) if letters else None,
        "duplicate_paragraphs": len(paragraphs) - len(set(paragraphs)),
        "potential_headers": headers,
        "potential_footers": footers,
        "potential_headings": len(headings) + sum(
            len(re.findall("דיון והכרעה|סוף דבר", line)) for line in labels if line not in headings
        ),
        "joined_punctuation": len(re.findall(r"[.!?][א-ת]", text)),
        "discussion_offset": discussion if discussion >= 0 else None,
        "reasoning_offset": reasoning.start() if reasoning else None,
        "decision_offset": decision.start() if decision else None,
        "has_reasoning": discussion >= 0 or bool(reasoning) or any(re.fullmatch(REASONING, h) for h in headings),
        "has_decision": bool(decision) or any(re.fullmatch(DECISION, h) for h in headings),
        "exceeds_35000": len(text) > 35000,
    }


def build_report(total: int, retrieved: int, rows: list[dict], skipped: list[str]) -> str:
    lines = [
        "# ניתוח ראשוני של פסקי הדין",
        "",
        f"ברשימה: {total} | נאספו: {retrieved} | נותחו: {len(rows)}",
    ]
    if skipped:
        lines.extend(["", "## החרגות ובדיקות איכות", *skipped])
    if not rows:
        lines.extend(["", "אין טקסטים מאומתים לניתוח. אין נתוני אורך, איכות או מבנה ואין בסיס להמלצות ניקוי."])
        return "\n".join(lines) + "\n"

    lines.extend(["", "## מדדים למסמך", "", "| מדד | מינימום | חציון | ממוצע | מקסימום |",
                  "|---|---:|---:|---:|---:|"])
    for key, title in METRICS.items():
        values = [row[key] for row in rows if row[key] is not None]
        if values:
            lines.append(f"| {title} | {min(values)} | {median(values)} | {mean(values):.2f} | {max(values)} |")
    lines.extend(["", "## סימנים ובעיות איכות לבדיקה"])
    for key in [*FLAGS, "repeated_whitespace", "directional_characters", "duplicate_paragraphs", "joined_punctuation"]:
        ids = [row["case_id"] for row in rows if row[key]]
        lines.append(f"- {FLAGS.get(key) or METRICS[key]}: {len(ids)}" + (f" ({', '.join(ids)})" if ids else ""))
    lines.extend([
        "",
        f"מסמכים בשורה אחת: {sum(r['lines'] == 1 for r in rows)}. "
        "במקרים אלה ספירת פסקאות לפי שורות ריקות אינה משקפת מבנה משפטי.",
        "",
        "מיקומים ראשונים בתווי Python מאפס, לא גבולות חיתוך. מקף מציין שלא נמצא ביטוי.",
        "",
        "| תיק | דיון והכרעה | ביטוי הנמקה | ביטוי החלטה |",
        "|---|---:|---:|---:|",
        *["| " + " | ".join(str(row[k]) if row[k] is not None else "-" for k in
                            ("case_id", "discussion_offset", "reasoning_offset", "decision_offset")) + " |"
          for row in rows],
        "",
        "כותרות וביטויי הכרעה הם סימנים בלבד. היעדר זיהוי אינו מוכיח היעדר תוכן.",
        "",
        "## הצעות לבדיקה בלבד",
        "לא בוצע ניקוי. יש לבדוק ידנית את המקרים שסומנו לפני שינוי הטקסט.",
    ])
    return "\n".join(lines) + "\n"


def main() -> None:
    documents = read_manifest()["documents"]
    texts, skipped, accepted = inventory(documents)
    sources = []
    for doc in documents:
        key = doc["case_id"]
        if key not in texts:
            continue
        sources.append(f"- {key}: [{doc['source']}]({doc['source_url']})")
        if doc.get("candidate_publication_date", doc["publication_date"]) != doc["publication_date"]:
            skipped.append(f"- {key}: תאריך הפרסום במועמדים שונה מתאריך ה־API")
        if doc.get("api_court", doc["court"]) != doc["court"]:
            skipped.append(f"- {key}: הבדל בכתיב בית המשפט")
    normalized = {key: "".join(text.split()) for key, text in texts.items()}
    counts = Counter(normalized.values())
    rows = [
        {"case_id": key, **analyze_text(text), "potential_duplicate": counts[normalized[key]] > 1}
        for key, text in texts.items()
    ]
    reports = DATA / "reports"
    reports.mkdir(exist_ok=True)
    with (reports / "eda_summary.csv").open("w", encoding="utf-8-sig", newline="") as output:
        writer = csv.DictWriter(output, fieldnames=["case_id", *METRICS, *FLAGS,
                                                    "discussion_offset", "reasoning_offset", "decision_offset"])
        writer.writeheader()
        writer.writerows(rows)
    retrieved = sum(d["retrieval_status"] == "retrieved" for d in documents)
    report = build_report(len(documents), retrieved, rows, skipped)
    report += "\n## מקורות\n\n" + "\n".join(sources) + "\n"
    (reports / "eda_report.md").write_text(report, encoding="utf-8")
    (reports / "dataset_progress.md").write_text(
        progress(documents, texts, accepted) + "\n## מקורות\n\n" + "\n".join(sources) + "\n",
        encoding="utf-8",
    )
    print(f"Listed: {len(documents)}, retrieved: {retrieved}, analyzed: {len(rows)}")


if __name__ == "__main__":
    main()
