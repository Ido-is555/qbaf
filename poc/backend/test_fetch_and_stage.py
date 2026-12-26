import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from fetch_and_stage import MULTIPLE, check, decode, preserve, project, records, sha, validate_map


class StagingChecks(unittest.TestCase):
    def test_identity(self):
        text = "משפט בדיקה בלבד. לא קרה אירוע אמיתי."
        response = dict(id=42, case_number="TEST", full_text=text, summary="not input")
        row = dict(lawsite_id=42, case_number="TEST", full_text_chars=len(text), raw_text_sha256=sha(text))
        self.assertEqual(check(row, response), text)
        for change in (dict(full_text=text + "א"), dict(id=41), dict(case_number="OTHER"), dict(full_text="")):
            with self.subTest(change=change), self.assertRaises(ValueError):
                check(row, {**response, **change})

    def test_projection(self):
        raw = "abc123defghi"
        expected = "abc[ID]def\n\nhi"
        mask = dict(source_start=3, source_end=6, replacement="[ID]")
        spec = dict(spans=[[0, 9], [10, 12]], privacy_replacements=[mask], candidate_sha256=sha(expected))
        text, mapping = project(raw, spec)
        self.assertEqual(text, expected)
        self.assertEqual(mapping[-1]["source_end"], 12)
        row = dict(selection=spec, candidate_map=mapping, full_text_chars=len(raw))
        validate_map(text, row)
        with self.assertRaises(ValueError):
            project(raw, {**spec, "candidate_sha256": "bad"})
        with self.assertRaises(ValueError):
            project(raw, {**spec, "spans": [[0, 9], [8, 12]]})
        mapping[1]["clean_start"] += 1
        with self.assertRaises(ValueError):
            validate_map(text, row)

    def test_invalid_json_and_duplicate_documents(self):
        for payload in (b'{"a":1,"a":2}', b"\xff", b'{"value":NaN}', json.dumps({"a": "\ufffd"}).encode()):
            with self.assertRaises(ValueError):
                decode(payload)
        with self.assertRaises(ValueError):
            records({"documents": [{"id": "AG-D01"}] * 2}, 2)

    def test_multiple_parties_not_conflated_with_insurance(self):
        self.assertRegex("הנתבע 1 והנתבעת 2", MULTIPLE)
        self.assertRegex("הנתבעים", MULTIPLE)
        self.assertNotRegex("לנתבע ביטוח צד ג׳", MULTIPLE)

    def test_private_copy_is_immutable(self):
        with TemporaryDirectory() as folder:
            file = Path(folder) / "test.json"
            preserve(file, b"{}")
            preserve(file, b"{}")
            with self.assertRaises(ValueError):
                preserve(file, b"[]")
            self.assertEqual(file.read_bytes(), b"{}")
