import json
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from threading import Thread

import pytest
from fastapi.testclient import TestClient

import main

EXAMPLES = Path(__file__).resolve().parent.parent / "examples"
SAMPLE = json.loads((EXAMPLES / "sample_input.json").read_text(encoding="utf-8"))
TEXT = (EXAMPLES / "sample_ruling.txt").read_text(encoding="utf-8")
client = TestClient(main.app)


@pytest.fixture
def approved(monkeypatch):
    """Treats the sample ruling as approved input. The approval rules are tested in test_candidates_api.py."""
    monkeypatch.setattr(main, "authorize_model_input", lambda filename, text: None)


def test_analyze_then_approve(monkeypatch, approved):
    monkeypatch.setattr(main, "extract_claims", lambda text, filename: SAMPLE)
    first = client.post("/api/analyze", json={"filename": "x.txt", "text": TEXT})
    assert first.status_code == 200 and first.json()["summary"]["root_strength"] == .5312

    body = {"qbaf": first.json()["qbaf"], "source_text": TEXT, "removed_ids": ["a6"]}
    second = client.post("/api/evaluate", json=body)
    assert second.status_code == 200
    assert second.json()["summary"]["leaning"] == "plaintiff"


@pytest.mark.parametrize("body", [
    {"qbaf": {"nodes": []}}, {"qbaf": SAMPLE, "removed_ids": ["a1"]}, {"qbaf": SAMPLE, "weights": "other"}, {},
])
def test_bad_request_is_not_a_server_error(body):
    assert client.post("/api/evaluate", json=body).status_code == 422


def test_upload_json():
    r = client.post("/api/upload", files={"file": ("case.json", json.dumps(SAMPLE).encode())})
    assert r.status_code == 200 and r.json()["qbaf"]["root_id"] == "a1" and "summary" in r.json()


def test_extractor_failure_returns_a_message(monkeypatch, approved):
    def fail(text, filename):
        raise RuntimeError("אין מפתח")
    monkeypatch.setattr(main, "extract_claims", fail)
    r = client.post("/api/analyze", json={"filename": "x.txt", "text": TEXT})
    assert r.status_code == 500 and "אין מפתח" in r.json()["detail"]


@pytest.fixture
def extractor(monkeypatch):
    """A local stand-in for the extraction service. Set `status` and `body`; read `received`."""
    class Handler(BaseHTTPRequestHandler):
        status, body, received = 200, SAMPLE, None

        def do_POST(self):
            Handler.received = self.path, json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            self.send_response(Handler.status)
            self.end_headers()
            self.wfile.write(json.dumps(Handler.body).encode())

        def log_message(self, *args):
            pass

    server = HTTPServer(("127.0.0.1", 0), Handler)
    Thread(target=server.serve_forever, daemon=True).start()
    monkeypatch.setenv("EXTRACTOR_URL", f"http://127.0.0.1:{server.server_port}/")
    yield Handler
    server.shutdown()
    server.server_close()


def analyze():
    return client.post("/api/analyze", json={"filename": "x.txt", "text": TEXT})


def test_unapproved_text_never_reaches_the_extraction_service(extractor):
    assert analyze().status_code == 403
    assert extractor.received is None


def test_analyze_calls_the_extraction_service(extractor, approved):
    r = analyze()
    assert r.status_code == 200 and r.json()["summary"]["root_strength"] == .5312
    assert extractor.received == ("/extract", {"id": "x.txt", "text": TEXT})


@pytest.mark.parametrize("status, detail, expected", [
    (422, "No claims", "לא נמצאו טענות"), (502, "LLM extraction failed: quota", "quota"), (500, None, "HTTP 500"),
])
def test_extraction_service_errors_are_explained(extractor, approved, status, detail, expected):
    extractor.status, extractor.body = status, {"detail": detail} if detail else []
    r = analyze()
    assert r.status_code == 502 and expected in r.json()["detail"]


def test_extraction_service_is_down(monkeypatch, approved):
    monkeypatch.setenv("EXTRACTOR_URL", "http://127.0.0.1:9")
    r = analyze()
    assert r.status_code == 502 and "אין חיבור" in r.json()["detail"]
