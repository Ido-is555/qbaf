import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import case_db
import cases_api
import main
import model_input
from dataset import digest

EXAMPLES = Path(__file__).resolve().parent.parent / "examples"
SAMPLE = json.loads((EXAMPLES / "sample_input.json").read_text(encoding="utf-8"))
TEXT = (EXAMPLES / "sample_ruling.txt").read_text(encoding="utf-8")
SECRET = "הכרעה סודית לבדיקה"
client = TestClient(main.app)


def draft(key, **changes):
    return {"id": key, "filename": f"{key}.txt", "text": TEXT, "text_sha256": digest(TEXT.encode()),
            "blind_approved": False, "privacy_approved": False, "split": "development",
            "review_status": "pending", **changes}


def write_dataset(folder, drafts):
    full = [{"id": d["id"], "case_number": f"{n}-01-26", "text": f"{d['text']}\n{SECRET}", "source_type": "DOCX"}
            for n, d in enumerate(drafts, 1)]
    maps = [{"id": d["id"], "raw_sha256": "0" * 64, "candidate_sha256": d["text_sha256"],
             "source_map": [{"clean_start": 0, "clean_end": 10, "source_start": 5, "source_end": 15}]} for d in drafts]
    for name, data in ((case_db.FULL_FILE, full), (case_db.CANDIDATES_FILE, drafts), (case_db.SOURCE_MAP_FILE, maps)):
        (folder / name).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return folder


@pytest.fixture
def loaded(tmp_path):
    case_db.import_dataset(write_dataset(tmp_path, [draft("SYN-1"), draft("SYN-2", split="evaluation")]))
    return tmp_path


@pytest.fixture
def analyzed(monkeypatch, loaded):
    """One live analysis of SYN-1, with the approval rules and the extraction service replaced."""
    monkeypatch.setattr(main, "authorize_model_input", lambda filename, text: None)
    monkeypatch.setattr(main, "extract_claims", lambda text, filename: SAMPLE)
    return client.post("/api/analyze", json={"filename": "SYN-1.txt", "text": TEXT}).json()


def count(table):
    with case_db.connect() as db:
        return db.execute(f"SELECT count(*) FROM {table}").fetchone()[0]


def test_catalog_lists_cases_without_any_text(loaded):
    response = client.get("/api/cases")
    first, second = response.json()["cases"]
    assert (first["id"], first["case_number"], first["can_analyze"]) == ("SYN-1", "1-01-26", False)
    assert "נדרש אישור פרטיות" in first["reason"]
    assert "מסמך הערכה" in second["reason"]
    assert SECRET not in response.text and TEXT[:40] not in response.text


def test_text_is_released_only_when_approved(loaded, monkeypatch):
    assert client.get("/api/cases/SYN-1/text").status_code == 403
    monkeypatch.setattr(cases_api, "released_text", lambda key: "טקסט מאושר")
    assert client.get("/api/cases/SYN-1/text").json() == {"filename": "SYN-1.txt", "text": "טקסט מאושר"}
    assert client.get("/api/cases").json()["cases"][0]["reason"] == ""


def test_approval_flags_in_the_dataset_do_not_open_the_model(tmp_path):
    flags = {"blind_approved": True, "privacy_approved": True, "review_status": "approved"}
    case_db.import_dataset(write_dataset(tmp_path, [draft("SYN-1", **flags)]))
    case, = client.get("/api/cases").json()["cases"]
    assert not case["can_analyze"] and case["reason"] == "נדרש אישור לשליחה למודל"
    assert client.post("/api/analyze", json={"filename": "SYN-1.txt", "text": TEXT}).status_code == 403


def test_importing_again_updates_and_keeps_analyses(loaded, analyzed):
    case_db.import_dataset(write_dataset(loaded, [draft("SYN-1", review_status="hold")]))
    first, second = client.get("/api/cases").json()["cases"]
    assert (first["review_status"], first["analyses"], second["id"]) == ("hold", 1, "SYN-2")
    assert count("case_texts") == 4 and count("source_spans") == 2


@pytest.mark.parametrize("change", [{"text": "טקסט אחר"}, {"split": "test"}, {"blind_approved": 1}])
def test_bad_dataset_writes_nothing(tmp_path, change):
    with pytest.raises(ValueError):
        case_db.import_dataset(write_dataset(tmp_path, [draft("SYN-1"), draft("SYN-2", **change)]))
    assert count("cases") == 0


def test_analysis_is_saved_and_can_be_opened(analyzed):
    saved, = client.get("/api/analyses").json()["analyses"]
    assert (saved["id"], saved["case_id"], saved["reviewed_at"]) == (analyzed["analysis_id"], "SYN-1", None)
    assert saved["claims"] == len(SAMPLE["nodes"]) and saved["root_strength"] == .5312
    opened = client.get(f"/api/analyses/{saved['id']}").json()
    assert opened["source_text"] == TEXT and opened["result"] == analyzed


def test_review_replaces_the_saved_graph(analyzed):
    body = {"qbaf": analyzed["qbaf"], "source_text": TEXT, "removed_ids": ["a6"], "analysis_id": analyzed["analysis_id"]}
    result = client.post("/api/evaluate", json=body).json()
    opened = client.get(f"/api/analyses/{analyzed['analysis_id']}").json()
    assert opened["reviewed_at"] and opened["result"] == result
    assert count("analyses") == 1 and count("claims") == len(SAMPLE["nodes"]) - 1


def test_evaluate_without_or_with_unknown_id_saves_nothing(analyzed):
    for extra in ({}, {"analysis_id": "missing"}):
        response = client.post("/api/evaluate", json={"qbaf": analyzed["qbaf"], "removed_ids": ["a6"], **extra})
        assert response.status_code == 200 and "analysis_id" not in response.json()
    assert count("claims") == len(SAMPLE["nodes"])
    assert client.get("/api/analyses/missing").status_code == 404


def test_database_failure_does_not_lose_the_analysis(monkeypatch, tmp_path):
    monkeypatch.setenv("ARGUEGRAPH_DB", str(tmp_path))  # A folder, so SQLite cannot open it.
    monkeypatch.setattr(main, "authorize_model_input", lambda filename, text: None)
    monkeypatch.setattr(main, "extract_claims", lambda text, filename: SAMPLE)
    response = client.post("/api/analyze", json={"filename": "x.txt", "text": TEXT})
    assert response.status_code == 200 and "analysis_id" not in response.json()
    assert client.get("/api/analyses").status_code == 500


def test_removing_a_case_removes_every_copy(loaded, analyzed):
    path = loaded / "annotation.json"
    path.write_text(json.dumps({"annotator_id": "A1", "nodes": [{"id": "a1"}], "edges": []}), encoding="utf-8")
    assert case_db.import_annotation("SYN-1", path) == "A1"
    assert case_db.remove_case("SYN-1") and not case_db.remove_case("SYN-1")
    for table in ("annotations", "analyses", "claims", "relations"):
        assert count(table) == 0
    assert SECRET.encode() in case_db.db_path().read_bytes()  # SYN-2 is still there.
    case_db.remove_case("SYN-2")
    assert SECRET.encode() not in case_db.db_path().read_bytes()


def test_saved_result_file_is_loaded_once(loaded):
    result = json.loads((EXAMPLES / "sample_response.json").read_text(encoding="utf-8"))
    result["qbaf"]["document_id"] = "SYN-1"
    path = loaded / "SYN-1_result.json"
    path.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    assert case_db.import_analysis(path) and case_db.import_analysis(path) is None
    saved, = client.get("/api/analyses").json()["analyses"]
    assert (saved["case_id"], saved["origin"]) == ("SYN-1", "import")


@pytest.mark.parametrize("origin, allowed", [
    ("http://localhost:5173", True), ("http://127.0.0.1:5190", True),
    ("https://example.com", False), ("http://localhost.example.com", False),
])
def test_only_local_pages_may_read(origin, allowed):
    response = client.get("/api/cases", headers={"Origin": origin})
    assert ("access-control-allow-origin" in response.headers) is allowed


def test_prepared_text_opens_only_its_exact_version(loaded, monkeypatch, tmp_path):
    monkeypatch.setattr(model_input, "DATA", tmp_path)
    monkeypatch.setattr(model_input, "read_manifest", lambda: {"documents": []})
    record = {"text": TEXT, "text_sha256": digest(TEXT.encode()), "approval_note": "test"}
    (tmp_path / "prepared_input.json").write_text(json.dumps({"SYN-1": record}), encoding="utf-8")
    assert client.get("/api/cases/SYN-1/text").json()["text"] == TEXT
    assert client.get("/api/cases/SYN-2/text").status_code == 403
    model_input.authorize_model_input("SYN-1.txt", TEXT)
    for name, text in (("SYN-1.txt", f"{TEXT} {SECRET}"), ("SYN-2.txt", TEXT)):
        with pytest.raises(ValueError):
            model_input.authorize_model_input(name, text)
    record["text"] += SECRET
    (tmp_path / "prepared_input.json").write_text(json.dumps({"SYN-1": record}), encoding="utf-8")
    assert client.get("/api/cases/SYN-1/text").status_code == 403
