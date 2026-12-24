import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

import annotation
import dataset
import model_input
from dataset import digest
from main import app


class CandidateApiTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for module in (annotation, dataset, model_input):
            override = patch.object(module, "DATA", self.root)
            override.start()
            self.addCleanup(override.stop)
        self.client = TestClient(app)
        self.text = "התובע טען כי רכבו נפגע בצומת. הנתבע טען כי עצר לפני הכניסה."
        original = "פרטים פרטיים: אדם לדוגמה.\n" + self.text + "\nהכרעה: התביעה התקבלה."
        self.doc = dict(dataset.DEFAULTS, case_id="SYN-1", case_number="1", court="test",
                        judgment_date="2025-01-01", source="test", source_url="https://example.org/1",
                        usage_restrictions="synthetic test", complete=True, relevant=True,
                        verification_status="verified", manual_review_status="approved",
                        quality_status="passed", blind_sha256=digest(self.text.encode()))
        dataset.store(self.doc, b"synthetic original", original.encode(), "txt")
        dataset.save_manifest({"documents": [self.doc]})
        start = original.index(self.text)
        self.review = {"text_sha256": self.doc["text_sha256"], "blind_approved": True,
                       "privacy_approved": True, "model_approved": True,
                       "spans": [[start, start + len(self.text)]]}
        (self.root / "model_input").mkdir()
        self.save_review()
        self.record = {
            "id": "SYN-1", "filename": "SYN-1.txt", "text": self.text,
            "text_sha256": digest(self.text.encode("utf-8")),
            "blind_approved": True, "privacy_approved": True,
            "review_status": "approved", "split": "development",
            "ground_truth": "synthetic truth not for model",
            "outcome": "synthetic decision not for model",
        }

    def save_review(self):
        (self.root / "model_input" / "SYN-1.json").write_text(json.dumps(self.review), encoding="utf-8")

    def upload(self, payload):
        return self.client.post(
            "/api/upload",
            files={"file": ("02_candidates.json", json.dumps(payload).encode(), "application/json")},
        )

    def test_selected_candidate_only_reaches_extractor(self):
        with patch("main.extract_qbaf_from_text", return_value={"nodes": [{"id": "a1"}], "edges": []}) as extract:
            response = self.upload([self.record])
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["mode"], "candidates")
            candidate, = response.json()["candidates"]
            self.assertEqual(set(candidate), {"id", "eligible", "reason", "text"})
            result = self.client.post("/api/analyze", json={"filename": candidate["id"] + ".txt",
                                                            "text": candidate["text"]})
            self.assertEqual(result.status_code, 200)
            extract.assert_called_once_with(self.text, filename="SYN-1.txt")
            self.assertEqual(result.json()["qbaf"]["nodes"][0]["final_score"], 0.5)

    def test_unapproved_or_changed_candidate_is_not_exposed(self):
        response = self.upload([{**self.record, "blind_approved": False}])
        self.assertEqual(response.status_code, 200)
        candidate, = response.json()["candidates"]
        self.assertFalse(candidate["eligible"])
        self.assertNotIn("text", candidate)
        response = self.upload([{**self.record, "text": self.text + "א"}])
        self.assertEqual(response.status_code, 400)

    def test_analysis_rejects_unapproved_or_leaking_text_from_any_route(self):
        with patch("main.extract_qbaf_from_text") as extract:
            for field in ("blind_approved", "privacy_approved", "model_approved"):
                with self.subTest(field=field):
                    self.review[field] = False
                    self.save_review()
                    result = self.client.post("/api/analyze", json={"filename": "SYN-1.txt", "text": self.text})
                    self.assertEqual(result.status_code, 403)
                    self.review[field] = True
            self.save_review()
            for filename, text in (
                ("SYN-1.txt", self.text + " הכרעה: התביעה התקבלה."),
                ("SYN-1.txt", self.text + " פרטים פרטיים: אדם לדוגמה."),
                ("unknown.txt", self.text),
                ("../SYN-1.txt", self.text),
            ):
                with self.subTest(filename=filename, text=text):
                    result = self.client.post("/api/analyze", json={"filename": filename, "text": text})
                    self.assertEqual(result.status_code, 403)
            extract.assert_not_called()

    def test_candidate_flags_cannot_override_local_review(self):
        self.review["privacy_approved"] = False
        self.save_review()
        with patch("main.extract_qbaf_from_text") as extract:
            candidate, = self.upload([self.record]).json()["candidates"]
            result = self.client.post("/api/analyze", json={"filename": candidate["id"] + ".txt",
                                                            "text": candidate["text"]})
            self.assertEqual(result.status_code, 403)
            extract.assert_not_called()

    def test_existing_graph_and_text_uploads(self):
        graph = self.client.post("/api/upload", files={
            "file": ("graph.json", json.dumps({"nodes": [{"id": "a1"}], "edges": []}), "application/json")
        })
        self.assertEqual(graph.status_code, 200)
        self.assertEqual(graph.json()["qbaf"]["nodes"][0]["final_score"], 0.5)
        text = self.client.post("/api/upload", files={"file": ("sample.txt", self.text.encode(), "text/plain")})
        self.assertEqual(text.status_code, 200)
        self.assertEqual(text.json()["raw_text"], self.text)
