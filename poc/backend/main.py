import json
from typing import Any, Dict, List, Literal, Optional

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from qbaf_analysis import GraphError, analyze_qbaf
from qbaf_engine import DEFAULT_BASE_SCORE
from claim_extractor import ExtractionError, extract_claims

from fastapi import Depends
from candidates import prepare_candidates
from cases_api import router as cases_router, store_analysis, store_review
from model_input import authorize_model_input

load_dotenv()

app = FastAPI(title="QBAF Legal Argument Analyzer POC")

app.add_middleware(
    CORSMiddleware,
    # The server returns saved rulings, so only pages served from this computer may read it.
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(cases_router)

SUPPORTED_EXTENSIONS = (".txt", ".json")


class AnalyzeTextRequest(BaseModel):
    filename: str
    text: str


class EvaluateRequest(BaseModel):
    qbaf: Dict[str, Any]
    source_text: Optional[str] = None
    weights: Literal["uniform", "levels", "given"] = "uniform"
    removed_ids: List[str] = []
    analysis_id: Optional[str] = None


@app.get("/api/health")
def health():
    return {"status": "ok", "semantics": "DF-QuAD", "base_score": DEFAULT_BASE_SCORE}


def require_approved_input(req: AnalyzeTextRequest):
    if not req.text or len(req.text.strip()) < 30:
        raise HTTPException(status_code=400, detail="הטקסט קצר מדי לניתוח טיעונים.")
    try:
        authorize_model_input(req.filename, req.text)
    except ValueError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error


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

        try:
            result = analyze_qbaf(parsed_json, weights="given")
        except GraphError as e:
            raise HTTPException(status_code=422, detail=str(e))
        return {
            "mode": "json",
            "filename": filename,
            "raw_text": content,
            **result,
        }

    return {
        "mode": "txt",
        "filename": filename,
        "raw_text": content,
        "char_count": len(content),
    }


@app.post("/api/analyze", dependencies=[Depends(require_approved_input)])
def analyze_text(req: AnalyzeTextRequest):
    """
    EX01, EX02, QB01, DS03: חילוץ טענות וקשרים באמצעות LLM וחישוב עוצמות DF-QuAD.
    """
    try:
        extracted = extract_claims(req.text, filename=req.filename)
        return store_analysis(req.filename, req.text, analyze_qbaf(extracted, source_text=req.text))
    except ExtractionError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except GraphError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"שגיאה בתהליך החילוץ והניתוח: {str(e)}")


@app.post("/api/evaluate")
def evaluate(req: EvaluateRequest):
    """
    IR07, IR08, RP03: חישוב הגרף ונתוני הסיכום אחרי שהמשתמש תיקן ואישר את הטענות. בלי קריאה למודל השפה.
    עם analysis_id, התוצאה נשמרת במאגר במקום הגרסה הקודמת של אותו ניתוח.
    """
    try:
        result = analyze_qbaf(req.qbaf, req.source_text, req.weights, req.removed_ids)
    except GraphError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return store_review(req.analysis_id, result)
