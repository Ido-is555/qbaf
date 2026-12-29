"""Endpoints for the local database: the ruling catalog and saved analyses."""
import logging
import sqlite3

from fastapi import APIRouter, HTTPException

import case_db
from candidates import prepare_candidates
from model_input import approved_model_input

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")


def _approved_text(case_id: str) -> str | None:
    """The text approved for the model, by the same rule that guards /api/analyze. Otherwise None."""
    try:
        return approved_model_input(case_id)["text"]
    except (OSError, ValueError, KeyError, TypeError):
        return None


def _case(row: dict) -> dict:
    text = row.pop("candidate_text")
    sha256 = row.pop("candidate_sha256")
    row["candidate_chars"] = len(text)
    row["can_analyze"] = _approved_text(row["id"]) is not None
    record = {**row, "text": text, "text_sha256": sha256}
    row["reason"] = "" if row["can_analyze"] else (
        prepare_candidates([record])[0]["reason"] or "נדרש אישור לשליחה למודל")
    return row


@router.get("/cases")
def cases():
    """The catalog. Texts are never included: they hold personal information and the court's decision."""
    try:
        return {"cases": [_case(row) for row in case_db.list_cases()]}
    except sqlite3.Error as error:
        raise HTTPException(status_code=500, detail="לא ניתן לקרוא את מאגר פסקי הדין.") from error


@router.get("/cases/{case_id}/text")
def case_text(case_id: str):
    text = _approved_text(case_id)
    if text is None:
        raise HTTPException(status_code=403, detail="פסק הדין טרם אושר לניתוח, ולכן הטקסט שלו אינו נמסר.")
    return {"filename": f"{case_id}.txt", "text": text}


@router.get("/analyses")
def analyses():
    try:
        return {"analyses": case_db.list_analyses()}
    except sqlite3.Error as error:
        raise HTTPException(status_code=500, detail="לא ניתן לקרוא את הניתוחים השמורים.") from error


@router.get("/analyses/{analysis_id}")
def analysis(analysis_id: str):
    try:
        saved = case_db.get_analysis(analysis_id)
    except sqlite3.Error as error:
        raise HTTPException(status_code=500, detail="לא ניתן לקרוא את הניתוח השמור.") from error
    if saved is None:
        raise HTTPException(status_code=404, detail="הניתוח לא נמצא במאגר.")
    return {
        "id": saved["id"], "filename": saved["filename"], "source_text": saved["source_text"],
        "created_at": saved["created_at"], "reviewed_at": saved["reviewed_at"],
        "result": {**saved["result"], "analysis_id": saved["id"]},
    }


def store_analysis(filename: str, text: str, result: dict) -> dict:
    """Saves a new analysis and adds its id. A database failure never loses the result itself."""
    try:
        return {**result, "analysis_id": case_db.save_analysis(filename, text, result)}
    except (sqlite3.Error, OSError):
        logger.exception("Analysis was not saved")
        return result


def store_review(analysis_id: str | None, result: dict) -> dict:
    if not analysis_id:
        return result
    try:
        return {**result, "analysis_id": analysis_id} if case_db.save_review(analysis_id, result) else result
    except (sqlite3.Error, OSError):
        logger.exception("Review was not saved")
        return result
