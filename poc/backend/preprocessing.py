import json
import re
from collections import Counter
from html import escape

from dataset import DATA, digest, inventory, read_manifest

JOINED = re.compile(r"(?<=[.!?])(?=[א-ת])")
HEADER = re.compile(r"פסק[ -]דין")
BOUNDARY = re.compile(
    r"(?<=[.!?])\s+(?=[א-ת0-9])|(?<=;)\s+(?=מחד גיסא)"
    r"|(?<=,)\s+(?=אך (?:לא הביא|לא מצאתי|אין בכך|בכך לא די)|אולם (?:הטענות|לא הוכיח)|דבר המלמד|אלא שסבורני|התברר ועלה|יחד עם זאת, הסתפקתי|כי הלכה למעשה הודתה)"
    r"|(?<=התברר ועלה )(?=מעדויות)|(?<=לרכבו )(?=באמצעות חוות דעת)"
    r"|(?<!\S)(?=דיון והכרעה|סוף דבר|סיכומו של דבר|אשר על כן|ועל כן מצאתי)"
    r"|(?<=דיון והכרעה)\s+(?=התובע|הנתבע|לטענת|לגרסת)"
    r"|(?<=, )(?=אך לטענתם|אך לטענתה|אולם לא הוכח|אך איני|ואני קובע)"
)
DECISION = re.compile(
    r"סוף דבר|סיכומו של דבר|אשר על כן|התוצאה:|אני (?:מחייב|מורה על מחיקת|מקבל את התביעה)"
    r"|אחייב|אפסוק|ישולמו?|ישלמו|תשלם לתובע|תישא הנתבעת|התביעה.{0,35}(?:מתקבל|נדחית)"
    r"|הוצאות משפט|צו להוצאות|ההודעה.{0,30}מתקבלת|ריבית (?:פיגורים|שקלית)"
)
REASONING = re.compile(
    r"דיון והכרעה|לאחר ש(?:שמעתי|עיינתי)|מסקנתי|סבורני|שוכנעתי|בעיניי|אציין|מצאתי|התרשמתי"
    r"|אני (?:קובע|מוצא|מקבל|מעדיף|סבור|דוחה)|בחרתי להעדיף|דין (?:התביעה|בקשת)"
    r"|יש לדחות|יש לקבל|מלוא האחריות|חלה עליו האחריות|מוטלת? על|דבר המלמד|אין בכך כדי"
    r"|אמינ|מהימ|קוהרנטי|גרסה כבושה|סתיר[הו]|סתירות|חוסר עקביות|לא נסתר|מתיישב|לא הובהר"
    r"|(?<!ל)הוכיח|הוכח|לא הביא אסמכתאות|לא עמדה? בנטל|לא העמידה ראיות|אחריות לתאונה מוטלת"
    r"|הסתפקתי|בכך לא די|אין מנוס|מקובלת עליי|אשם תורם בשיעור|נקבע הנזק|לא הגישה חוות|איני מקבל"
    r"|הטענות אינן|התברר ועלה|ניתן להיווכח|שמירת מרחק כדין|לא ראיתי|לא סביר|היה מצופה"
)
PROCEDURE = re.compile(
    r"רשות ערעור|ניתן היום|המזכירות|לשלוח לצדדים|בהתאם (?:להוראות )?לתקנה"
    r"|בהתאם להוראות תקנה|הורתי כי|הומצאה לצד|המציא.{0,20}כתבי הטענות"
)
PARTY_RULES = [
    ("third_party_arguments", r"הצד השלישי (?:הציג|טען|העיד|אישר)|בכתב ההגנה של הצד השלישי|צד ג[׳'] טען|מעדויות נהג"),
    ("defendant_arguments", r"(?:גרסת|לטענת|לגרסת|נציג|עדת|עדות) הנתבע|בכתב ההגנה טענה|טענות הנתבעת"
     r"|הנתבע(?:ת|ים)?(?: \d)? (?:אמנם מכחישה|מצידה|הכחיש|טענ|טוע|העיד|הוסיף|מציין|הבהיר|תיאר|עצמה הודתה|דיווחה)"
     r"|נהג רכב הנתבעת הדגיש|במסגרת התביעה שכנגד|מחד גיסא, הנתבעת|הכחיש כי שמע"
     r"|הודתה .+? בכתב הגנתה|דרישה ששלחה התובעת|^עם זאת, טענה,|^מר \S+ העיד|^הנתבעת, חברת"
     r"|הגיש[הו] הודעה נגד|^אך לטענתם|הנתבע טען"),
    ("plaintiff_arguments", r"(?:גרסת|לטענת|לגרסת|נהגת|בתה של|טענות) התובע|נזקי התובע לפי טענתו"
     r"|התובע(?:ת|ים)?(?: \d)? (?:נהג|העיד|העמיד|עתר|הפעיל|סיפר|הדגיש|טוע|טענ)|עתר התובע"
     r"|טוען התובע|התובע טען|הבהיר התובע|הסביר התובע|העדה טוענת|הנהגת (?:העידה|הוסיפה)|גרסת נהגת רכב התובע"),
    ("evidence", r"חוות[ -]דעת|חשבוני|לפי שמאי|שכ[\"״]ט|שכר טרחת שמאי|דוח (?:השמאי|חקירה|החוקר)"
     r"|צירפ|צור[ףפ]|הציג|הוצגו|העד (?:התייצב|שלח|צילם)|העידו|נשמעו בדיון|תמונה של רכב|תעודת עובד ציבור"
     r"|מחוות הדעת|דוח החוקר|בנספחי כתב ההגנה|הוצג לעיוני מסמך|באותו המסמך|כפי שעלה מעדותה"),
]
BACKGROUND = re.compile(
    r"^(?:מבוא |הרקע: )?(?:זוהי תביעה|לפניי תביעה|בפניי תביעה|מדובר בתביעה|התאונה התרחשה"
    r"|המחלוקת המרכזית|זהות הצדדים|הסכסוך נולד|כתוצאה מהפגיעה|אין חולק|אין מחלוקת|פתח דבר|מהות הסכסוך)"
)
ELIGIBLE = {"factual_background", "plaintiff_arguments", "defendant_arguments",
            "third_party_arguments", "evidence"}
RISK = re.compile(r"עדיף|מעדיף|התרשמות|גרסה כבושה|מוכח|הודתה|הודה |מתיישב|נקבע|התקבל|נדח[הת]|לא נסתר|נמצא[הת]? |הוכח|נפסק|אחריות|לחייב|בהוצאות|שלא כדין|בבירור|מהימנ")
LABELS = {
    "metadata": "פרטי כותרת", "factual_background": "רקע עובדתי",
    "plaintiff_arguments": "גרסת התביעה", "defendant_arguments": "גרסת ההגנה",
    "third_party_arguments": "גרסת צד שלישי", "evidence": "ראיות",
    "judicial_reasoning": "הנמקה או הערכה שיפוטית", "final_decision": "הכרעה או חיוב",
    "procedural_information": "מידע דיוני", "uncertain": "גבול או ייחוס לא ברור",
}


def clean(raw: str) -> tuple[str, list[int], list[dict]]:
    chars, offsets, edits = [], [], []
    previous = 0
    for match in re.finditer(r"\s+|(?<=[.!?])(?=[א-ת])", raw):
        start, end = match.span()
        if start == end and re.search(r"(?:^|\s|\.)[א-ת]\.$", raw[max(0, start-3):start]):
            continue
        chars.extend(raw[previous:start])
        offsets.extend(range(previous, start))
        replacement = " " if start and end < len(raw) else ""
        if match.group() != replacement:
            edits.append(dict(raw_start=start, raw_end=end, clean_start=len(chars),
                              before=match.group(), after=replacement,
                              reason="punctuation" if start == end else "whitespace"))
        if replacement:
            chars.append(" ")
            offsets.append(start)
        previous = end
    chars.extend(raw[previous:])
    offsets.extend(range(previous, len(raw)))
    return "".join(chars), offsets, edits


def classify(text: str, context: str) -> tuple[str, str]:
    for category, pattern in [("procedural_information", PROCEDURE),
                              ("final_decision", DECISION), ("judicial_reasoning", REASONING)]:
        match = pattern.search(text)
        if match:
            if match.group() == "מתיישב" and text.startswith("עוד הוסיף התובע"):
                return "plaintiff_arguments", "דברי צד לבדיקה"
            if match.group() == "הוכח" and text.startswith("כמו כן, נטען כי דרישת התובע"):
                return "defendant_arguments", "דברי צד לבדיקה"
            return category, match.group()
    if re.match(r"^(?:תקנה |ברע|בע[\"״]א|בת[\"״]א|סעיף |הנה כי כן|משכך|מכל מקום|לנוכח|אכן רצוי|לו היה)", text):
        return "uncertain", "נדרש בירור ההקשר המשפטי"
    if BACKGROUND.match(text):
        return "factual_background", "פתיח עובדתי"
    if re.match(r"^\S+ טענה, כי", text):
        return "evidence", "דברי צד לבדיקה: שיוך הדוברת"
    if text.startswith(("כן העידה", "כמו כן, נטען")) and context in ELIGIBLE:
        return context, "המשך אפשרי של גרסה"
    matches = [(m.start(), category, m.group()) for category, rule in PARTY_RULES if (m := re.search(rule, text))]
    if matches:
        _, category, reason = min(matches)
        return category, reason
    if re.match(r"^(?:נטען|כמו כן, נטען|כן העידה|לדבריה|לגרסתה|לאחר שיצרה|לאחר מכן, דיווחה"
                r"|לאחר זאת|הנהגת ירדה|העד |בשובו|בעודו עומד|בשל עומס|חרף הצפירות|עדות זו תומכת, לשיטתו"
                r"|הרכב האחר|רכב צד ג|בעת פנייתו|בניכוי |לכך יש להוסיף כי התובע|כן נשא התובע|רק כאשר נשאלה)", text):
        return (context if context in ELIGIBLE else "uncertain"), "המשך אפשרי של גרסה"
    return "uncertain", "אין סימן מספיק לייחוס"


def analyze(key: str, raw: str) -> dict:
    text, offsets, edits = clean(raw)
    header = HEADER.search(text)
    body = header.end() if header and text.startswith("לפני כבוד") else 0
    cuts = {0, body, len(text)}
    for match in BOUNDARY.finditer(text, body):
        if not re.search(r"(?:^|[\s.])[א-ת]\.$", text[max(0, match.start()-3):match.start()]):
            cuts.add(match.end())
    starts = sorted(cuts)
    segments = []
    context = "uncertain"
    for a, b in zip(starts, starts[1:]):
        part = text[a:b].strip()
        if not part:
            continue
        a = text.index(part, a, b)
        b = a + len(part)
        if a < body:
            category, reason = "metadata", "כותרת עד פסק הדין"
        else:
            category, reason = classify(part, context)
        start, end = offsets[a], offsets[b-1] + 1
        segments.append(dict(id=f"{key}-{start}-{end}", raw_start=start, raw_end=end,
                             clean_start=a, clean_end=b, text=part, section=category,
                             reason=reason, included=category in ELIGIBLE,
                             review=category == "uncertain" or reason.startswith(("המשך", "דברי צד"))
                             or (category in ELIGIBLE and (bool(RISK.search(part)) or part.endswith(",")))
                             or (category not in ELIGIBLE and bool(re.search("העיד|טענ|הציגה|עתר|חוות דעת", part)))
                             or (context in ("judicial_reasoning", "final_decision") and category in ELIGIBLE)))
        context = category
    kept = [s for s in segments if s["included"]]
    blind = " ".join(s["text"] for s in kept)
    cursor = 0
    for segment in kept:
        segment["blind_start"] = cursor
        segment["blind_end"] = cursor + len(segment["text"])
        cursor = segment["blind_end"] + 1
    stats = dict(original=len(raw), cleaned=len(text), blind=len(blind), segments=len(segments),
                 excluded=len(segments)-len(kept), uncertain=sum(s["review"] for s in segments),
                 adjacency_before=len(JOINED.findall(raw)), adjacency_after=len(JOINED.findall(text)),
                 transformations=Counter(e["reason"] for e in edits))
    return dict(case_id=key, text_sha256=digest(raw.encode()), blind_sha256=digest(blind.encode()),
                status="pending", cleaned=text, changes=edits, segments=segments, stats=stats,
                spans=[[s["raw_start"], s["raw_end"]] for s in kept], format="continuous-1",
                blind_approved=False,
                blind=blind, leakage=[m.group() for m in RISK.finditer(blind)])


def review_html(result: dict, raw: str, doc: dict) -> str:
    stats = result["stats"]
    rows = []
    for s in result["segments"]:
        state = "flag" if s["review"] else "keep" if s["included"] else "omit"
        rows.append(f'<tr class="{state}"><td dir="ltr">{s["id"]}</td>'
                    f'<td>{LABELS[s["section"]]}</td><td>{"נכלל" if s["included"] else "הוחרג"}'
                    f'<br>{escape(s["reason"])}</td><td>{escape(s["text"])}</td></tr>')
    risk = " · ".join(result["leakage"]) or "לא נמצאה התאמה נוספת במילון; אין בכך אישור להיעדר דליפה"
    return f"""<details><summary>{doc['case_id']} — מקור {stats['original']}, נקי {stats['cleaned']},
    טיוטה {stats['blind']} תווים | {stats['segments']} מקטעים, {stats['excluded']} בחוץ,
    {stats['uncertain']} לבירור | ממתין לבדיקה</summary>
    <a href="{escape(doc['source_url'])}">{escape(doc['source'])}</a>
    <details><summary>מקור מלא</summary><pre>{escape(raw)}</pre></details>
    <details><summary>טקסט נקי · הצמדות {stats['adjacency_before']} לפני, {stats['adjacency_after']} אחרי</summary>
    <pre>{escape(result['cleaned'])}</pre></details>
    <h3>טיוטה בלבד — דליפה אפשרית: {escape(risk)}</h3><pre>{escape(result['blind'])}</pre>
    <table><tr><th>מזהה וטווח מקור</th><th>סוג משוער</th><th>הצעה וסיבה</th><th>טקסט</th></tr>
    {''.join(rows)}</table></details>"""


def main() -> None:
    documents = read_manifest()["documents"]
    texts, issues, _ = inventory(documents)
    processed = DATA / "processed"
    candidates = DATA / "blind_candidates"
    reports = DATA / "reports"
    for folder in (processed, candidates, reports):
        folder.mkdir(exist_ok=True)
    pages = ["""<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8">
    <title>בקרת טיוטות</title><style>body{font:17px/1.6 Arial;max-width:1200px;margin:2em auto}
    summary{cursor:pointer;background:#e9eff6;padding:12px;margin:6px}td{padding:9px}
    pre{white-space:pre-wrap;font:inherit}.flag{background:#fff1bf}.omit{background:#fbe3e3}
    .keep{background:#e0f4e9}</style><h1>ביקורת פנימית בלבד — אין להפיץ למתייגים</h1>
    <p>ירוק: מוצע לשימור. אדום: הוחרג. צהוב: דורש בירור, לרבות טענות בתוך הנמקה.
    בדקו פרטיות, רמזי תוצאה והשמטות מול המקור. טווחים מאפס, סוף לא כלול.</p>"""]
    for doc in sorted(documents, key=lambda d: not d["demo"]):
        key = doc["case_id"]
        if key not in texts:
            if doc["retrieval_status"] == "retrieved":
                raise ValueError(f"{key}: unavailable source: {issues}")
            continue
        result = analyze(key, texts[key])
        result["text_sha256"] = doc["text_sha256"]
        pages.append(review_html(result, texts[key], doc))
        blind = result.pop("blind")
        (candidates / f"{key}.txt").write_bytes(blind.encode())
        (processed / f"{key}.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        print(key, result["stats"])
    (reports / "review.html").write_text("\n".join(pages) + "</html>", encoding="utf-8")


if __name__ == "__main__":
    main()
