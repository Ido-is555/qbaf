import json
import logging
import re
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from candidates import prepare_candidates
from model_input import approved_model_input
from qbaf_engine import evaluate_qbaf_df_quad, DEFAULT_BASE_SCORE
from llm_extractor import extract_qbaf_from_text

load_dotenv()

logger = logging.getLogger(__name__)
app = FastAPI(title="QBAF Legal Argument Analyzer POC")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SUPPORTED_EXTENSIONS = (".txt", ".json")


class AnalyzeTextRequest(BaseModel):
    filename: str
    text: str


@app.get("/api/health")
def health():
    return {"status": "ok", "semantics": "DF-QuAD", "base_score": DEFAULT_BASE_SCORE}


@app.post("/api/upload")
async def upload_document(file: UploadFile = File(...)):
    """
    DA01, DA03, DA05: קליטת קובץ, בדיקת תקינות והחזרת התוכן לאימות לפני ניתוח.
    """
    filename = file.filename or ""
    if not filename.lower().endswith(SUPPORTED_EXTENSIONS):
        raise HTTPException(
            status_code=400,
            detail="פורמט קובץ לא נתמך. יש להעלות קובץ טקסט (.txt) או קובץ QBAF מובנה (.json).",
        )

    raw_bytes = await file.read()
    if not raw_bytes or len(raw_bytes.strip()) == 0:
        raise HTTPException(status_code=400, detail="הקובץ שהועלה ריק.")

    try:
        content = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise HTTPException(
            status_code=400,
            detail="לא ניתן לקרוא את הקובץ. יש לוודא שהקובץ שמור בקידוד UTF-8 תקין.",
        )

    if filename.lower().endswith(".json"):
        try:
            parsed_json = json.loads(content)
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=400, detail=f"קובץ JSON לא תקין: {e.msg}")
        if isinstance(parsed_json, list):
            try:
                candidates = prepare_candidates(parsed_json)
            except ValueError as e:
                raise HTTPException(status_code=400, detail=str(e))
            return {"mode": "candidates", "filename": filename, "candidates": candidates}
        try:
            if not isinstance(parsed_json, dict) or "nodes" not in parsed_json or "edges" not in parsed_json:
                raise ValueError("חסרים שדות nodes או edges.")
        except ValueError as e:
            raise HTTPException(
                status_code=400,
                detail=f"קובץ ה-JSON אינו תואם למבנה QBAF הנדרש: {str(e)}",
            )

        evaluated = evaluate_qbaf_df_quad(parsed_json, base_score=DEFAULT_BASE_SCORE)
        return {
            "mode": "json",
            "filename": filename,
            "raw_text": content,
            "qbaf": evaluated,
        }

    return {
        "mode": "txt",
        "filename": filename,
        "raw_text": content,
        "char_count": len(content),
    }


@app.post("/api/analyze")
def analyze_text(req: AnalyzeTextRequest):
    """
    EX01, EX02, QB01, DS03: חילוץ טענות וקשרים באמצעות LLM וחישוב עוצמות DF-QuAD.
    """
    if not req.text or len(req.text.strip()) < 30:
        raise HTTPException(status_code=400, detail="הטקסט קצר מדי לניתוח טיעונים.")

    if not re.fullmatch(r"[A-Za-z0-9_-]+\.txt", req.filename, flags=re.IGNORECASE):
        raise HTTPException(status_code=403, detail="נדרש מזהה של מסמך מאושר.")
    try:
        approved = approved_model_input(req.filename[:-4])
    except (OSError, ValueError, KeyError, TypeError) as e:
        logger.warning("Approved input unavailable: %s", type(e).__name__)
        raise HTTPException(status_code=403, detail="אין קלט מאושר לשימוש במודל עבור המסמך.")
    if req.text != approved["text"]:
        raise HTTPException(status_code=403, detail="הטקסט אינו תואם לגרסה המאושרת.")

    try:
        extracted = extract_qbaf_from_text(approved["text"], filename=req.filename)
        evaluated = evaluate_qbaf_df_quad(extracted, base_score=DEFAULT_BASE_SCORE)
        return {"qbaf": evaluated}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"שגיאה בתהליך החילוץ והניתוח: {str(e)}")