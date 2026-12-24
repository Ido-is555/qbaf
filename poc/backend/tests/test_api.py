import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import main

EXAMPLES = Path(__file__).resolve().parent.parent / "examples"
SAMPLE = json.loads((EXAMPLES / "sample_input.json").read_text(encoding="utf-8"))
TEXT = (EXAMPLES / "sample_ruling.txt").read_text(encoding="utf-8")
client = TestClient(main.app)


def test_analyze_then_approve(monkeypatch):
    monkeypatch.setattr(main, "extract_qbaf_from_text", lambda text, filename: SAMPLE)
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


def test_extractor_failure_returns_a_message(monkeypatch):
    def fail(text, filename):
        raise RuntimeError("אין מפתח")
    monkeypatch.setattr(main, "extract_qbaf_from_text", fail)
    r = client.post("/api/analyze", json={"filename": "x.txt", "text": TEXT})
    assert r.status_code == 500 and "אין מפתח" in r.json()["detail"]
