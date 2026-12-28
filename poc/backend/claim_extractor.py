"""Client for the claim extraction service (backend/main.py, POST /extract)."""
import json
import os
import urllib.error
import urllib.request

DEFAULT_URL = "http://localhost:8001"
TIMEOUT_SECONDS = 180


class ExtractionError(Exception):
    """Extraction failed. The message is in Hebrew and safe to show to the user."""


def _detail(error: urllib.error.HTTPError) -> str:
    try:
        return str(json.loads(error.read())["detail"])
    except (ValueError, KeyError, TypeError):
        return f"HTTP {error.code}"


def extract_claims(text: str, filename: str) -> dict:
    """Sends a ruling to the extraction service and returns its graph, before any scoring."""
    base_url = os.getenv("EXTRACTOR_URL", DEFAULT_URL).rstrip("/")
    request = urllib.request.Request(
        f"{base_url}/extract",
        data=json.dumps({"id": filename, "text": text}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        if error.code == 422:
            raise ExtractionError("לא נמצאו טענות במסמך.") from error
        raise ExtractionError(f"חילוץ הטענות נכשל: {_detail(error)}") from error
    except TimeoutError as error:
        raise ExtractionError("שרת חילוץ הטענות לא השיב בזמן. אפשר לנסות שוב.") from error
    except OSError as error:
        raise ExtractionError("אין חיבור לשרת חילוץ הטענות. יש לוודא שהוא פועל.") from error
    except ValueError as error:
        raise ExtractionError("שרת חילוץ הטענות החזיר תשובה לא תקינה.") from error
