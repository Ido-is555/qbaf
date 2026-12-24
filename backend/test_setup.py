import json
import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from schemas import DocumentInput, RawClaim


BACKEND_DIR = Path(__file__).resolve().parent
DATA_PATH = BACKEND_DIR.parent / "docs" / "ArgueGraph_20_Documents.json"

load_dotenv(BACKEND_DIR / ".env")

with open(DATA_PATH, "r", encoding="utf-8") as f:
    data = json.load(f)

doc_raw = next(d for d in data["documents"] if d["id"] == "AG-D09")
doc = DocumentInput(**doc_raw)
print(f"Loaded document: {doc.id} ({len(doc.text)} chars)")

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

response = client.models.generate_content(
    model="gemini-3.5-flash-lite",
    contents=f"חלץ טענה אחת בלבד של התובע מהטקסט הבא:\n\n{doc.text[:600]}",
    config={
        "response_mime_type": "application/json",
        "response_schema": RawClaim,
        "temperature": 0.0,
    },
)

claim = RawClaim.model_validate_json(response.text)
print("LLM response OK:")
print(claim.model_dump_json(indent=2))
print("Exact quote in text?", claim.quote_he in doc.text)