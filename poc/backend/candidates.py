import re

from dataset import digest


def prepare_candidates(records: object) -> list[dict]:
    if not isinstance(records, list) or not records:
        raise ValueError("נדרשת רשימה לא ריקה של מועמדים.")

    candidates = []
    seen = set()
    for index, record in enumerate(records, 1):
        if not isinstance(record, dict):
            raise ValueError(f"רשומה {index}: נדרש אובייקט.")
        key, text = record.get("id"), record.get("text")
        if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]+", key) or key in seen:
            raise ValueError(f"רשומה {index}: מזהה חסר, לא תקין או כפול.")
        seen.add(key)
        if not isinstance(text, str) or not text.strip():
            raise ValueError(f"רשומה {index}: טקסט חסר.")
        if record.get("text_sha256") != digest(text.encode("utf-8")):
            raise ValueError(f"רשומה {index}: טביעת הטקסט אינה תואמת.")
        if type(record.get("blind_approved")) is not bool or type(record.get("privacy_approved")) is not bool:
            raise ValueError(f"רשומה {index}: נדרשים דגלי אישור בוליאניים.")
        if record.get("review_status") not in ("pending", "hold", "approved"):
            raise ValueError(f"רשומה {index}: סטטוס הביקורת אינו תקין.")
        if record.get("split") not in ("development", "evaluation"):
            raise ValueError(f"רשומה {index}: חלוקת הנתונים אינה תקינה.")

        reasons = []
        if record["review_status"] != "approved":
            reasons.append("נדרש אישור ביקורת")
        if not record["blind_approved"]:
            reasons.append("נדרש אישור קלט עיוור")
        if not record["privacy_approved"]:
            reasons.append("נדרש אישור פרטיות")
        if record["split"] != "development":
            reasons.append("מסמך הערכה אינו מיועד להדגמה")
        if not 30 <= len(text.strip()) or len(text) > 35000:
            reasons.append("אורך הטקסט חייב להיות בין 30 ל-35,000 תווים")
        candidate = {"id": key, "eligible": not reasons, "reason": "; ".join(reasons)}
        if not reasons:
            candidate["text"] = text
        candidates.append(candidate)
    return candidates
