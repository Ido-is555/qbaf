import json
import re

from dataset import DATA, digest, inventory, read_manifest

ANNOTATORS = ("A1", "A2", "A3", "A4")
OFFSETS = "UTF-16, LF, end exclusive"
PARTIES = ("תביעה", "הגנה", "צד ג׳", "משותף", "לא ברור")


def blind_text(doc: dict, original: str, review: dict | None = None) -> str:
    key = doc["case_id"]
    if review is None:
        review = json.loads((DATA / "model_input" / f"{key}.json").read_bytes())
    if review["text_sha256"] != doc["text_sha256"] or review["blind_approved"] is not True:
        raise ValueError(f"{key}: blind review required")
    parts = []
    previous = 0
    for start, end in review["spans"]:
        if not previous <= start < end <= len(original):
            raise ValueError(f"{key}: invalid source range")
        parts.append(original[start:end].replace("\r\n", "\n").replace("\r", "\n"))
        previous = end
    if review.get("format") == "continuous-1":
        from preprocessing import clean
        body = " ".join(clean(part)[0] for part in parts)
    else:
        body = "\n\n".join(parts)
    if not body.strip() or "".join(body.split()) == "".join(original.split()):
        raise ValueError(f"{key}: missing or unredacted input")
    if digest(body.encode()) != doc["blind_sha256"]:
        raise ValueError(f"{key}: reviewed text checksum mismatch")
    return body


def batch(accepted: list[dict], texts: dict) -> dict:
    documents = [
        {"id": d["case_id"], "text": blind_text(d, texts[d["case_id"]])}
        for d in sorted(accepted, key=lambda d: d["case_id"]) if d["annotate"] is True
    ]
    version = digest(json.dumps(documents, ensure_ascii=False, indent=2).encode())[:12]
    return {"mode": "annotation", "version": version, "documents": documents}


def valid_quote(encoded: bytes, start: int, end: int, quote: str) -> bool:
    return (type(start) is int and type(end) is int and 0 <= start < end <= len(encoded) // 2
            and isinstance(quote, str) and bool(quote.strip())
            and encoded[2*start:2*end] == quote.encode("utf-16-le"))


def graph_completed(export: dict, team: dict) -> set[str]:
    expected = {doc["id"]: doc["text"] for doc in team["documents"]}
    work = export.get("schema") == "ArgueGraph-Team-1"
    cases = export["cases"] if work else [export]
    seen = set()
    done = set()
    for case in cases:
        key = case["document_id"]
        if key not in expected or key in seen or case["demo"] is not False:
            raise ValueError("Unknown, repeated or practice document")
        seen.add(key)
        text = expected[key]
        if work and case["text"] != text:
            raise ValueError(f"{key}: text mismatch")
        if not work and case["text_sha256"] != digest(text.encode()):
            raise ValueError(f"{key}: missing or incorrect text hash")
        if type(case["done"]) is not bool or not isinstance(case["comment"], str):
            raise ValueError(f"{key}: invalid completion fields")
        if not isinstance(case["nodes"], list) or not isinstance(case["edges"], list):
            raise ValueError(f"{key}: invalid graph")
        encoded = text.encode("utf-16-le")
        ids, references, pairs = set(), set(), set()
        for node in case["nodes"]:
            evidence = node["evidence"]
            start, end = evidence["start"], evidence["end"]
            kind, party = node["kind"], node["speaker_he"]
            ref = start, end, kind, party
            if (not re.fullmatch(r"A[1-9]\d*", node["id"]) or node["id"] in ids
                    or not valid_quote(encoded, start, end, evidence["quote_he"]) or ref in references
                    or not isinstance(node["claim_he"], str) or not node["claim_he"].strip()
                    or kind not in ("argument", "evidence", "unclear") or party not in PARTIES
                    or type(node["review"]) is not bool
                    or ((kind == "unclear" or party == "לא ברור") and not node["review"])):
                raise ValueError(f"{key}: invalid graph node")
            ids.add(node["id"])
            references.add(ref)
        for edge in case["edges"]:
            pair = edge["source"], edge["target"]
            if (not set(pair) <= ids or pair[0] == pair[1] or pair in pairs
                    or edge["type"] not in ("support", "attack", "unclear")):
                raise ValueError(f"{key}: invalid graph edge")
            pairs.add(pair)
        if case["done"] and (ids or case["comment"].strip()):
            done.add(key)
    if work and export["current_id"] not in seen:
        raise ValueError("Invalid current document")
    return done


def completed(export: dict, team: dict, annotator: str) -> set[str]:
    if (team["mode"] != "annotation" or export.get("annotator") != annotator
            or annotator not in ANNOTATORS or export.get("offsets") != OFFSETS):
        raise ValueError("Invalid annotation identity, mode or offsets")
    try:
        if export.get("schema") == "ArgueGraph-Team-1" or export.get("schema_version") == "manual-1":
            return graph_completed(export, team)
        return legacy_completed(export, team)
    except (KeyError, TypeError, AttributeError) as error:
        raise ValueError(f"{annotator}: malformed annotation export") from error


def legacy_completed(export: dict, team: dict) -> set[str]:
    if (export["schema"] != "arguegraph-v2" or export["mode"] != "annotation"
            or export["version"] != team["version"] or export["documents"] != team["documents"]):
        raise ValueError("Invalid annotation schema or batch")
    done = set()
    for doc, result in zip(team["documents"], export["annotations"], strict=True):
        key = doc["id"]
        if key != result["case_id"]:
            raise ValueError("Annotation case mismatch")
        encoded = doc["text"].encode("utf-16-le")
        ids = set()
        for item in result["items"]:
            a, b = item["start"], item["end"]
            if (not valid_quote(encoded, a, b, item["quote"]) or item["id"] in ids
                    or item["party"] not in PARTIES
                    or item["type"] not in ("טענה", "ראיה", "לא ברור")):
                raise ValueError(f"{key}: invalid annotation or offset")
            ids.add(item["id"])
        pairs = set()
        for edge in result["edges"]:
            pair = edge["from"], edge["to"]
            if (not set(pair) <= ids or pair[0] == pair[1] or pair in pairs
                    or edge["type"] not in ("תמיכה", "תקיפה", "לא ברור")):
                raise ValueError(f"{key}: invalid relation")
            pairs.add(pair)
        if result["done"] is True and (ids or result["comment"].strip()):
            done.add(key)
    return done


def independent_exports(folder, team: dict, name: str) -> set[str]:
    paths = [folder / f"ArgueGraph_annotation_{name}.json",
             *folder.glob(f"work_{name}_*.json"), *folder.glob(f"graph_{name}_*.json")]
    done, seen = set(), set()
    for path in paths:
        if not path.is_file():
            continue
        export = json.loads(path.read_bytes())
        done.update(completed(export, team, name))
        if export.get("schema") == "ArgueGraph-Team-1":
            keys = {case["document_id"] for case in export["cases"]}
        elif export.get("schema_version") == "manual-1":
            keys = {export["document_id"]}
        else:
            keys = {doc["id"] for doc in export["documents"]}
        if seen & keys:
            raise ValueError(f"{name}: multiple submissions for {seen & keys}")
        seen.update(keys)
    return done


def progress(documents: list[dict], texts: dict, accepted: list[dict]) -> str:
    team = batch(accepted, texts)
    folder = DATA / "annotations" / team["version"]
    annotated = {d["id"] for d in team["documents"]}
    for name in ANNOTATORS:
        annotated &= independent_exports(folder, team, name)
    consensus = 0
    for doc in accepted:
        key = doc["case_id"]
        if key in annotated and doc["ground_truth_status"] == "approved":
            path = DATA / "ground_truth" / team["version"] / f"{key}.json"
            if path.is_file():
                truth = json.loads(path.read_bytes())
                if truth["case_id"] != key or truth["version"] != team["version"] or truth["mode"] != "consensus":
                    raise ValueError(f"{key}: invalid consensus record")
                consensus += 1
    demo = []
    for doc in accepted:
        if doc["demo"] is True and doc["blind_sha256"]:
            blind_text(doc, texts[doc["case_id"]])
            demo.append(doc["case_id"])
    ready = "מוכן" if 5 <= len(demo) <= 10 else "לא מוכן"
    return "\n".join([
        "# התקדמות המאגר", "",
        f"- רשומות מועמדות כולל אלו שנאספו: {len(documents)}",
        f"- טרם נאספו: {sum(d['retrieval_status'] != 'retrieved' for d in documents)}",
        f"- נאספו לפי הרישום: {sum(d['retrieval_status'] == 'retrieved' for d in documents)}",
        f"- טקסטים זמינים עם טביעות תקינות: {len(texts)}",
        f"- טקסטים מלאים ורלוונטיים בבדיקה ראשונית: {sum(d['case_id'] in texts and d['complete'] and d['relevant'] for d in documents)}",
        f"- אומתו: {sum(d['case_id'] in texts and d['verification_status'] == 'verified' for d in documents)}",
        f"- אושרו: {len(accepted)}/100; חסרים: {max(0, 100-len(accepted))}",
        f"- נבחרו לתיוג: {len(team['documents'])}; הושלמו בידי ארבעה: {len(annotated)}/60",
        f"- מאגר ייחוס מוסכם: {consensus}",
        f"- מועמדים להדגמה: {', '.join(d['case_id'] for d in documents if d['demo'])}",
        f"- הדגמה (5–10): {len(demo)}; {ready} {', '.join(demo)}", "",
    ])


if __name__ == "__main__":
    texts, issues, accepted = inventory(read_manifest()["documents"])
    team = batch(accepted, texts)
    if not team["documents"]:
        raise SystemExit("No approved blind documents selected")
    folder = DATA / "annotations" / team["version"]
    folder.mkdir(parents=True, exist_ok=True)
    with (folder / "team.json").open("x", encoding="utf-8") as output:
        json.dump(team, output, ensure_ascii=False, indent=2)
    for document in team["documents"]:
        with (folder / f"{document['id']}.txt").open("xb") as output:
            output.write(document["text"].encode())
    print(folder)
