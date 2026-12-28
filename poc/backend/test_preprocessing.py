import unittest
from copy import deepcopy

from annotation import OFFSETS, completed
from dataset import digest
from preprocessing import analyze, clean


class PreprocessingTests(unittest.TestCase):
    def test_conservative_edits_and_trace(self):
        raw = '  התובע  לא שילם 1,000.50 ₪ ביום 3.7.2025.הנתבע לא שילם 30%.\r\nע"א 123/24 א.ב. '
        text, offsets, edits = clean(raw)
        self.assertEqual(text, 'התובע לא שילם 1,000.50 ₪ ביום 3.7.2025. הנתבע לא שילם 30%. ע"א 123/24 א.ב.')
        self.assertEqual(offsets[text.index("הנתבע")], raw.index("הנתבע"))
        replay = raw
        for edit in reversed(edits):
            a, b = edit["raw_start"], edit["raw_end"]
            self.assertEqual(raw[a:b], edit["before"])
            replay = replay[:a] + edit["after"] + replay[b:]
        self.assertEqual(replay, text)
        self.assertEqual(clean(text)[2], [])

    def test_embedded_arguments_not_lost(self):
        raw = ("לפני כבוד השופט פסק דיןהתובע טוען כי לא עצר.מסקנתי היא כי דין התביעה להתקבל. "
               "הנתבעת הכחישה כל מעורבות. התובע עתר לפיצוי בסך 900 ₪, אך לא מצאתי להיעתר. "
               "אני מחייב את הנתבעת לשלם 100 ₪. התובע טוען כי לא עצר.")
        result = analyze("T", raw)
        self.assertEqual(result["blind"].count("התובע טוען כי לא עצר."), 2)
        self.assertIn("הנתבעת הכחישה", result["blind"])
        self.assertIn("900 ₪", result["blind"])
        for forbidden in ("מסקנתי", "100 ₪", "מצאתי", "כבוד השופט"):
            self.assertNotIn(forbidden, result["blind"])
        self.assertFalse(result["blind_approved"])
        self.assertEqual(len(set(s["id"] for s in result["segments"])), len(result["segments"]))
        for s in result["segments"]:
            original = raw[s["raw_start"]:s["raw_end"]]
            self.assertEqual(clean(original)[0], s["text"])
            if s["included"]:
                self.assertEqual(result["blind"][s["blind_start"]:s["blind_end"]], s["text"])

    def test_uncertain_and_credibility_with_explicit_heading(self):
        result = analyze("T", "דיון והכרעה התובע העיד כי ראה. גרסת התובע נמצאה אמינה. פרט לא ברור. הנתבע טען אחרת.")
        self.assertNotIn("אמינה", result["blind"])
        self.assertIn("התובע העיד", result["blind"])
        self.assertIn("הנתבע טען", result["blind"])
        self.assertTrue(any(s["section"] == "uncertain" and s["review"] for s in result["segments"]))


class TeamTests(unittest.TestCase):
    def setUp(self):
        self.text = "אב\U0001f697\nגד"
        self.team = dict(mode="annotation", version="v", documents=[dict(id="T", text=self.text)])
        first = dict(id="A1", kind="argument", speaker_he="תביעה", claim_he="אב", note="",
                     review=False, evidence=dict(start=0, end=2, quote_he="אב"))
        second = dict(id="A2", kind="evidence", speaker_he="לא ברור", claim_he="גד", note="",
                      review=True, evidence=dict(start=5, end=7, quote_he="גד"))
        self.graph = dict(document_id="T", nodes=[first, second], positions={}, done=True, comment="",
                          demo=False, edges=[dict(source="A2", target="A1", type="support")])
        self.manual = dict(self.graph, schema_version="manual-1", annotator="A1", offsets=OFFSETS,
                           text_sha256=digest(self.text.encode()))
        self.work = dict(schema="ArgueGraph-Team-1", annotator="A1", current_id="T", offsets=OFFSETS,
                         cases=[dict(self.graph, text=self.text)])

    def test_both_schemas_and_edge_direction(self):
        self.graph["edges"].append(dict(source="A1", target="A2", type="attack"))
        for export in (self.work, self.manual):
            self.assertEqual(completed(export, self.team, "A1"), {"T"})
        self.graph["edges"][0]["type"] = "unclear"
        self.graph["nodes"][1]["kind"] = "unclear"
        self.assertEqual(completed(self.manual, self.team, "A1"), {"T"})

    def test_reject_wrong_version_identity_or_demo(self):
        for change in (dict(text_sha256=None), dict(document_id="X"), dict(annotator="A2"),
                       dict(demo=True), dict(offsets="Python")):
            with self.subTest(change=change), self.assertRaises(ValueError):
                completed({**self.manual, **change}, self.team, "A1")
        self.work["cases"][0]["text"] += " "
        with self.assertRaises(ValueError):
            completed(self.work, self.team, "A1")

    def test_invalid_node_references_and_uncertainty(self):
        for change in (dict(review=False), dict(review=1), dict(id="A1"), dict(kind="other"),
                       dict(evidence=dict(start=4, end=6, quote_he="גד")),
                       dict(evidence=dict(start=5, end=7, quote_he="אב"))):
            export = deepcopy(self.manual)
            export["nodes"][1].update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                completed(export, self.team, "A1")
        self.manual["nodes"].append(dict(self.manual["nodes"][0], id="A3"))
        with self.assertRaises(ValueError):
            completed(self.manual, self.team, "A1")

    def test_invalid_edges(self):
        for source, target, kind in [("A2", "A1", "attack"), ("A1", "A1", "support"),
                                     ("A1", "X", "attack"), ("A1", "A2", "unknown")]:
            graph = deepcopy(self.manual)
            graph["edges"].append(dict(source=source, target=target, type=kind))
            with self.assertRaises(ValueError):
                completed(graph, self.team, "A1")
