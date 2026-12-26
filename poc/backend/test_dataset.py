import json
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import annotation
import dataset
import model_input
from collect_lawsite import extract
from eda import analyze_text


class DatasetTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        for module in (dataset, annotation, model_input):
            override = patch.object(module, "DATA", self.root)
            override.start()
            self.addCleanup(override.stop)
        self.doc = dict(dataset.DEFAULTS, case_id="T1", case_number="1", court="test",
                        judgment_date="2025-01-01", source="test", source_url="https://example.org/1",
                        usage_restrictions="unit tests only", complete=True, relevant=True,
                        verification_status="verified", manual_review_status="approved",
                        quality_status="passed")
        self.body = "אב\r\n\r\nגד"

    def store(self):
        dataset.store(self.doc, b"original", self.body.encode(), "txt")

    def test_original_and_full_text_only(self):
        raw = json.dumps(dict(url=self.doc["source_url"], case_number="1", full_text=self.body,
                              summary="excluded", published="2025-01-02", court="test")).encode()
        dataset.store(self.doc, raw, extract(self.doc, raw), "json")
        self.assertEqual((self.root / "raw" / "originals" / "T1.json").read_bytes(), raw)
        self.assertEqual(dataset.load_text(self.doc), self.body)
        with self.assertRaises(ValueError):
            extract(self.doc, raw.replace(b"full_text", b"commentary"))

    def test_missing_metadata(self):
        for invalid in ({"court": ""}, {"judgment_date": "2026-02-31"},
                        {"case_id": "../X"}, {"demo": True, "split": "test"}):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                dataset.validate({**self.doc, **invalid})

    def test_missing_or_changed_text(self):
        self.store()
        path = self.root / "raw" / "text" / "T1.txt"
        path.write_bytes(b"changed")
        self.assertFalse(dataset.inventory([self.doc])[2])
        path.unlink()
        texts, errors, accepted = dataset.inventory([self.doc])
        self.assertTrue(errors)
        self.assertFalse(texts or accepted)

    def test_duplicate_and_unapproved_excluded(self):
        self.store()
        other = dict(self.doc, case_id="T2", case_number="2")
        dataset.store(other, b"copy", "א ב גד".encode(), "txt")
        texts, issues, approved = dataset.inventory([self.doc, other])
        self.assertEqual((len(texts), len(issues), len(approved)), (2, 1, 1))
        for change in ({"complete": False}, {"relevant": False}, {"manual_review_status": "pending"}):
            self.assertFalse(dataset.inventory([{**self.doc, **change}])[2])
        report = annotation.progress([self.doc, other], texts, approved)
        self.assertIn("1/100", report)
        self.assertIn("99", report)
        self.assertIn("0/60", report)

    def test_synthetic_and_practice_are_not_real(self):
        self.store()
        for kind in ("synthetic", "practice"):
            texts, _, accepted = dataset.inventory([dict(self.doc, data_kind=kind)])
            self.assertFalse(texts or accepted)

    def test_authorized_local_import_requires_separate_review(self):
        dataset.save_manifest({"documents": []})
        path = self.root / "metadata.json"
        text = self.root / "input.txt"
        text.write_bytes(self.body.encode())
        info = dict(self.doc, authorized=True, retrieval_date="2026-01-02")
        path.write_text(json.dumps(info), encoding="utf-8")
        dataset.import_local(path, text, text)
        doc, = dataset.read_manifest()["documents"]
        self.assertEqual(dataset.load_text(doc), self.body)
        self.assertFalse(dataset.approved(doc))
        with self.assertRaises(ValueError):
            dataset.import_local(path, text, text)

    def test_tagging_schema_and_four_exports(self):
        self.store()
        self.doc.update(annotate=True, blind_sha256=dataset.digest("אב".encode()))
        review = dict(blind_approved=True, spans=[[0, 2]], text_sha256=self.doc["text_sha256"])
        (self.root / "model_input").mkdir()
        path = self.root / "model_input" / "T1.json"
        path.write_text(json.dumps(review), encoding="utf-8")
        texts = {"T1": self.body}
        team = annotation.batch([self.doc], texts)
        self.assertEqual(team["documents"], [{"id": "T1", "text": "אב"}])
        folder = self.root / "annotations" / team["version"]
        folder.mkdir(parents=True)
        item = dict(id="A1", start=0, end=1, quote="א", party="תביעה", type="טענה", speaker="", note="")
        result = dict(case_id="T1", done=True, items=[item], edges=[], comment="")
        export = dict(team, schema="arguegraph-v2", offsets="UTF-16, LF, end exclusive", annotations=[result])
        for i, name in enumerate(annotation.ANNOTATORS, 1):
            export["annotator"] = name
            (folder / f"ArgueGraph_annotation_{name}.json").write_text(json.dumps(export), encoding="utf-8")
            report = annotation.progress([self.doc], texts, [self.doc])
            self.assertIn("1/60" if i == 4 else "0/60", report)
        for change in ({"mode": "practice"}, {"version": "old"}):
            with self.assertRaises(ValueError):
                annotation.completed({**export, **change}, team, "A4")
        item["end"] = 2
        with self.assertRaises(ValueError):
            annotation.completed(export, team, "A4")
        review["spans"] = [[0, len(self.body)]]
        path.write_text(json.dumps(review), encoding="utf-8")
        with self.assertRaises(ValueError):
            annotation.batch([self.doc], texts)

    def test_inline_cues_do_not_require_line_breaks(self):
        metrics = analyze_text("א.ב דיון והכרעה לאחר ששמעתי סוף דבר")
        self.assertEqual(metrics["discussion_offset"], 4)
        self.assertEqual(metrics["joined_punctuation"], 1)
        self.assertTrue(metrics["has_reasoning"] and metrics["has_decision"])

    def test_approved_export_maps_only_reviewed_text(self):
        source = ("פרטים פרטיים: אדם לדוגמה.\r\nהתובע טוען  כי רכבו נפגע.הנתבע טען אחרת."
                  "\r\nהכרעה: התביעה התקבלה.")
        first = "התובע טוען  כי רכבו נפגע.הנתבע"
        second = "טען אחרת."
        self.body = source
        self.store()
        spans = [[source.index(part), source.index(part) + len(part)] for part in (first, second)]
        review = dict(text_sha256=self.doc["text_sha256"], blind_approved=True,
                      privacy_approved=True, model_approved=True, spans=spans, format="continuous-1")
        expected = "התובע טוען כי רכבו נפגע. הנתבע טען אחרת."
        self.doc["blind_sha256"] = dataset.digest(expected.encode())
        dataset.save_manifest({"documents": [self.doc]})
        (self.root / "model_input").mkdir()
        (self.root / "model_input" / "T1.json").write_text(json.dumps(review), encoding="utf-8")
        result = model_input.approved_model_input("T1")
        self.assertEqual(result["text"], expected)
        serialized = json.dumps(result, ensure_ascii=False)
        self.assertNotIn("הכרעה", serialized)
        self.assertNotIn("אדם לדוגמה", serialized)
        cursor = 0
        for part in result["source_map"]:
            self.assertEqual(part["text_start"], cursor)
            cursor = part["text_end"]
            start, end = part["source_start"], part["source_end"]
            if part["operation"] == "insert":
                self.assertIsNone(start)
                self.assertIsNone(end)
            else:
                self.assertTrue(any(a <= start < end <= b for a, b in spans))
                if part["operation"] == "copy":
                    self.assertEqual(expected[part["text_start"]:cursor], source[start:end])
                else:
                    self.assertTrue(source[start:end].isspace())
                    self.assertEqual(expected[part["text_start"]:cursor], " ")
        self.assertEqual(cursor, len(expected))
        self.assertIn("normalize", {item["operation"] for item in result["source_map"]})
        self.assertIn("insert", {item["operation"] for item in result["source_map"]})
        with patch("sys.argv", ["model_input.py", "T1"]), patch("sys.stdout", new_callable=io.StringIO):
            model_input.main()
            output = self.root / "approved_model_input" / "T1.json"
            self.assertEqual(json.loads(output.read_text(encoding="utf-8")), result)
            with self.assertRaises(FileExistsError):
                model_input.main()

    def test_export_requires_privacy_and_model_approval(self):
        source = "טקסט חסוי. התובע טען כי רכבו נפגע בצומת והנתבע הכחיש. הכרעה חסויה."
        self.body = source
        self.store()
        selected = "התובע טען כי רכבו נפגע בצומת והנתבע הכחיש."
        self.doc["blind_sha256"] = dataset.digest(selected.encode())
        dataset.save_manifest({"documents": [self.doc]})
        start = source.index(selected)
        review = dict(text_sha256=self.doc["text_sha256"], blind_approved=True,
                      privacy_approved=True, model_approved=True, spans=[[start, start + len(selected)]])
        (self.root / "model_input").mkdir()
        path = self.root / "model_input" / "T1.json"
        for field in ("privacy_approved", "model_approved", "blind_approved"):
            with self.subTest(field=field):
                path.write_text(json.dumps({**review, field: False}), encoding="utf-8")
                with self.assertRaises(ValueError):
                    model_input.approved_model_input("T1")

    def test_legacy_mapping_preserves_newlines_and_unicode(self):
        source = "סודי\r\nתאונה 🚗 התרחשה\r\nבצומת.\rעוד טענה.\nהכרעה"
        selected = "תאונה 🚗 התרחשה\r\nבצומת.\rעוד טענה."
        start = source.index(selected)
        review = {"spans": [[start, start + len(selected)]]}
        text, mapping = model_input.project_with_map(source, review)
        self.assertEqual(text, selected.replace("\r\n", "\n").replace("\r", "\n"))
        for item in mapping:
            piece = text[item["text_start"]:item["text_end"]]
            original = source[item["source_start"]:item["source_end"]]
            if item["operation"] == "copy":
                self.assertEqual(piece, original)
            else:
                self.assertEqual(piece, "\n")
                self.assertIn(original, ("\r", "\r\n"))
