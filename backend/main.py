from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agents import (
    build_extraction_output,
    build_nodes,
    extract_defendant,
    extract_plaintiff,
    extract_relations,
)
from schemas import DocumentInput, ExtractionOutput
from validator import ValidationReport, validate_extraction

app = FastAPI(title="ArgueGraph Claim Extractor API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DebugExtractionResponse(BaseModel):
    output: ExtractionOutput
    report: ValidationReport


def _run_pipeline(doc: DocumentInput) -> tuple[ExtractionOutput, ValidationReport]:
    text = doc.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Document text must not be empty.")

    try:
        plaintiff_claims = extract_plaintiff(text)
        defendant_claims = extract_defendant(text)
        nodes = build_nodes(plaintiff_claims, defendant_claims)
        if not nodes:
            raise HTTPException(
                status_code=422,
                detail="No claims could be extracted from the document.",
            )
        relations_result = extract_relations(nodes)
        raw_output = build_extraction_output(
            document_id=doc.id,
            nodes=nodes,
            relations_result=relations_result,
            case_numbers=doc.case_numbers,
        )
        cleaned_output, report = validate_extraction(raw_output, text)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"LLM extraction failed: {exc}") from exc

    print(
        f"[Extract] {doc.id}: nodes={report.total_nodes}, "
        f"quotes={report.exact_quote_matches + report.whitespace_fixed_quotes}/{report.total_nodes}, "
        f"edges={len(cleaned_output.edges)}, disconnected={report.disconnected_from_root}"
    )
    return cleaned_output, report


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/extract", response_model=ExtractionOutput)
def extract(doc: DocumentInput) -> ExtractionOutput:
    cleaned_output, _ = _run_pipeline(doc)
    return cleaned_output


@app.post("/extract/debug", response_model=DebugExtractionResponse)
def extract_debug(doc: DocumentInput) -> DebugExtractionResponse:
    cleaned_output, report = _run_pipeline(doc)
    return DebugExtractionResponse(output=cleaned_output, report=report)