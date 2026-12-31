import argparse
import json
import logging
import re

from annotation import blind_text
from dataset import DATA, digest, inventory, read_manifest
from preprocessing import clean

logger = logging.getLogger(__name__)


def project_with_map(original: str, review: dict) -> tuple[str, list[dict]]:
    chars = []
    mapping = []

    def emit(char: str, start: int | None, end: int | None, operation: str) -> None:
        pos = len(chars)
        chars.append(char)
        if (operation == "copy" and mapping and mapping[-1]["operation"] == "copy"
                and mapping[-1]["source_end"] == start):
            mapping[-1]["text_end"] = pos + 1
            mapping[-1]["source_end"] = end
        else:
            mapping.append({"text_start": pos, "text_end": pos + 1,
                            "source_start": start, "source_end": end, "operation": operation})

    continuous = review.get("format") == "continuous-1"
    separator = " " if continuous else "\n\n"
    for index, (start, end) in enumerate(review["spans"]):
        if index:
            for char in separator:
                emit(char, None, None, "insert")
        normalized = []
        origins = []
        cursor = start
        while cursor < end:
            next_pos = cursor + 1
            char = original[cursor]
            if char == "\r":
                if next_pos < end and original[next_pos] == "\n":
                    next_pos += 1
                char = "\n"
            normalized.append(char)
            origins.append((cursor, next_pos))
            cursor = next_pos
        part = "".join(normalized)
        if continuous:
            text, offsets, edits = clean(part)
            changes = {edit["clean_start"]: edit for edit in edits if edit["after"]}
        else:
            text, offsets, changes = part, list(range(len(part))), {}
        for pos, char in enumerate(text):
            if pos in changes:
                edit = changes[pos]
                a, b = edit["raw_start"], edit["raw_end"]
                if a == b:
                    emit(char, None, None, "insert")
                else:
                    emit(char, origins[a][0], origins[b - 1][1], "normalize")
            else:
                a, b = origins[offsets[pos]]
                emit(char, a, b, "copy" if original[a:b] == char else "normalize")
    return "".join(chars), mapping


def approved_model_input(key: str) -> dict:
    if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]+", key):
        raise ValueError("Invalid document ID")
    texts, _, accepted = inventory(read_manifest()["documents"])
    doc = next((item for item in accepted if item["case_id"] == key), None)
    if doc is None:
        raise ValueError("Document has not been approved")
    review = json.loads((DATA / "model_input" / f"{key}.json").read_bytes())
    if review.get("privacy_approved") is not True or review.get("model_approved") is not True:
        raise ValueError("Privacy and model-use approval required")
    original = texts[key]
    blind = blind_text(doc, original, review)
    projected, mapping = project_with_map(original, review)
    if blind != projected:
        raise ValueError("Source mapping does not match reviewed text")
    if not 30 <= len(blind.strip()) or len(blind) > 35000:
        raise ValueError("Approved text must be 30 to 35000 characters")
    return {"id": key, "text": blind, "text_sha256": doc["blind_sha256"],
            "source_sha256": doc["text_sha256"], "source_map": mapping}


def prepared_text(key: str) -> str | None:
    """A masked text without the decision that the team released as it is, or None.

    data/prepared_input.json holds {id: {text, text_sha256, approval_note}}. It is a lighter route than
    approved_model_input: the text was not checked against the source by a full manual review.
    """
    try:
        records = json.loads((DATA / "prepared_input.json").read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None
    record = records.get(key)
    if record is None:
        return None
    text = record["text"]
    if digest(text.encode()) != record["text_sha256"] or not 30 <= len(text.strip()) or len(text) > 35000:
        raise ValueError("Prepared text does not match its record")
    return text


def released_text(key: str) -> str:
    """The only text of this ruling that may be sent to the model."""
    try:
        return approved_model_input(key)["text"]
    except (OSError, ValueError, KeyError, TypeError):
        text = prepared_text(key)
        if text is None:
            raise
        return text


def authorize_model_input(filename: str, text: str) -> None:
    if not re.fullmatch(r"[A-Za-z0-9_-]+\.txt", filename, flags=re.IGNORECASE):
        raise ValueError("נדרש מזהה של מסמך מאושר.")
    try:
        approved = released_text(filename[:-4])
    except (OSError, ValueError, KeyError, TypeError) as error:
        logger.warning("Approved input unavailable: %s", type(error).__name__)
        raise ValueError("אין קלט מאושר לשימוש במודל עבור המסמך.") from error
    if text != approved:
        raise ValueError("הטקסט אינו תואם לגרסה המאושרת.")


def main() -> None:
    parser = argparse.ArgumentParser(description="Export one reviewed blind model input with source mapping.")
    parser.add_argument("id", help="Approved case ID")
    args = parser.parse_args()
    result = approved_model_input(args.id)
    folder = DATA / "approved_model_input"
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{result['id']}.json"
    with path.open("x", encoding="utf-8") as output:
        json.dump(result, output, ensure_ascii=False, indent=2)
    print(path)


if __name__ == "__main__":
    main()
