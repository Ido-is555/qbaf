import unittest

from candidates import prepare_candidates
from dataset import digest


class CandidateTests(unittest.TestCase):
    def setUp(self):
        self.text = "התובע טען כי רכבו נפגע בצומת. הנתבע טען כי עצר לפני הכניסה."
        self.record = {
            "id": "SYN-1", "filename": "SYN-1.txt", "text": self.text,
            "text_sha256": digest(self.text.encode("utf-8")),
            "blind_approved": True, "privacy_approved": True,
            "review_status": "approved", "split": "development",
        }

    def test_only_approved_input_is_exposed(self):
        record = {**self.record, "ground_truth": "not for model", "outcome": "not for model"}
        self.assertEqual(prepare_candidates([record]), [
            {"id": "SYN-1", "eligible": True, "reason": "", "text": self.text}
        ])
        for change in (
            {"blind_approved": False}, {"privacy_approved": False},
            {"review_status": "pending"}, {"review_status": "hold"}, {"split": "evaluation"},
        ):
            with self.subTest(change=change):
                result, = prepare_candidates([{**self.record, **change}])
                self.assertFalse(result["eligible"])
                self.assertNotIn("text", result)

    def test_invalid_integrity_or_shape_is_rejected(self):
        for records in (
            [], {}, [self.record, self.record],
            [{**self.record, "text": self.text + "א"}],
            [{**self.record, "id": "../unsafe"}],
            [{**self.record, "blind_approved": "true"}],
            [{**self.record, "review_status": "unknown"}],
        ):
            with self.subTest(records=records), self.assertRaises(ValueError):
                prepare_candidates(records)

    def test_long_approved_text_is_not_truncated(self):
        text = "א" * 35001
        result, = prepare_candidates([{**self.record, "text": text, "text_sha256": digest(text.encode())}])
        self.assertFalse(result["eligible"])
        self.assertNotIn("text", result)
