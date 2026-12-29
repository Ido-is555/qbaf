"""The local SQLite database: rulings, their review status, annotations and saved analyses.

The file holds legal texts and personal information. It lives under data/, which Git ignores.
Approval to send a text to a model is not decided here: see model_input.py.

    python case_db.py import FOLDER
    python case_db.py import-analysis AG-D08_result.json
    python case_db.py import-annotation AG-D10 annotation.json
    python case_db.py status
    python case_db.py remove AG-D08
"""
import argparse
import json
import os
import re
import sqlite3
import sys
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

import dataset
from candidates import prepare_candidates
from dataset import digest

FULL_FILE = "01_full_clean.json"
CANDIDATES_FILE = "02_candidates.json"
SOURCE_MAP_FILE = "03_private_source_map.json"

SCHEMA = """
CREATE TABLE IF NOT EXISTS cases (
    id TEXT PRIMARY KEY,
    case_number TEXT NOT NULL,
    source_type TEXT NOT NULL,
    split TEXT NOT NULL CHECK (split IN ('development', 'evaluation')),
    review_status TEXT NOT NULL CHECK (review_status IN ('pending', 'hold', 'approved')),
    blind_approved INTEGER NOT NULL CHECK (blind_approved IN (0, 1)),
    privacy_approved INTEGER NOT NULL CHECK (privacy_approved IN (0, 1)),
    imported_at TEXT NOT NULL
);
-- full: the whole ruling, including the decision. candidate: the reviewed-for-analysis draft without it.
CREATE TABLE IF NOT EXISTS case_texts (
    case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('full', 'candidate')),
    text TEXT NOT NULL,
    sha256 TEXT NOT NULL,
    PRIMARY KEY (case_id, kind)
);
-- Where each part of the candidate came from in the raw ruling. Code points, end exclusive.
CREATE TABLE IF NOT EXISTS source_spans (
    case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    clean_start INTEGER NOT NULL,
    clean_end INTEGER NOT NULL,
    source_start INTEGER NOT NULL,
    source_end INTEGER NOT NULL,
    PRIMARY KEY (case_id, clean_start)
);
CREATE TABLE IF NOT EXISTS annotations (
    case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    annotator TEXT NOT NULL,
    status TEXT NOT NULL,
    payload TEXT NOT NULL,
    imported_at TEXT NOT NULL,
    PRIMARY KEY (case_id, annotator)
);
-- result: the latest {qbaf, summary}. After a review it holds the reviewed graph.
CREATE TABLE IF NOT EXISTS analyses (
    id TEXT PRIMARY KEY,
    case_id TEXT REFERENCES cases(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    origin TEXT NOT NULL CHECK (origin IN ('live', 'import')),
    source_text TEXT NOT NULL,
    result TEXT NOT NULL,
    created_at TEXT NOT NULL,
    reviewed_at TEXT
);
CREATE TABLE IF NOT EXISTS claims (
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    node_id TEXT NOT NULL,
    side TEXT NOT NULL,
    claim_he TEXT NOT NULL,
    quote_he TEXT NOT NULL,
    final_score REAL NOT NULL,
    is_root INTEGER NOT NULL,
    PRIMARY KEY (analysis_id, node_id)
);
CREATE TABLE IF NOT EXISTS relations (
    analysis_id TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
    source TEXT NOT NULL,
    target TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('support', 'attack')),
    PRIMARY KEY (analysis_id, source, target)
);
CREATE INDEX IF NOT EXISTS analyses_by_date ON analyses (created_at DESC);
"""


def db_path() -> Path:
    return Path(os.getenv("ARGUEGRAPH_DB") or dataset.DATA / "arguegraph.db")


@contextmanager
def connect():
    """One transaction: commits on success, rolls back on any error, always closes the file."""
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=10)
    try:
        connection.row_factory = sqlite3.Row
        connection.execute("PRAGMA foreign_keys = ON")
        # Deleted rulings are overwritten, not just unlinked.
        connection.execute("PRAGMA secure_delete = ON")
        connection.executescript(SCHEMA)
        with connection:
            yield connection
    finally:
        connection.close()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _read(path: Path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


# --- importing the dataset ---

def _by_id(records: list, name: str) -> dict:
    result = {record["id"]: record for record in records}
    if len(result) != len(records):
        raise ValueError(f"{name}: מזהה כפול.")
    return result


def import_dataset(folder: Path) -> int:
    """Loads the three dataset files. Everything is checked before anything is written.

    Importing again updates the texts and the approval flags. A case missing from the new files is
    kept; use remove_case to delete one.
    """
    candidates = _read(folder / CANDIDATES_FILE)
    prepare_candidates(candidates)  # Checks ids, hashes, flags, status and split.
    drafts = _by_id(candidates, CANDIDATES_FILE)
    full = _by_id(_read(folder / FULL_FILE), FULL_FILE)
    maps = _by_id(_read(folder / SOURCE_MAP_FILE), SOURCE_MAP_FILE)
    if not set(drafts) == set(full) == set(maps):
        raise ValueError("שלושת הקבצים אינם כוללים אותם מזהים.")

    for key, draft in drafts.items():
        if not full[key]["text"].strip() or not full[key]["case_number"].strip():
            raise ValueError(f"{key}: חסרים טקסט מלא או מספר תיק.")
        if maps[key]["candidate_sha256"] != draft["text_sha256"]:
            raise ValueError(f"{key}: מפת המקור שייכת לגרסה אחרת של הטקסט.")
        for span in maps[key]["source_map"]:
            if not 0 <= span["clean_start"] < span["clean_end"] <= len(draft["text"]):
                raise ValueError(f"{key}: טווח במפת המקור חורג מהטקסט.")

    now = _now()
    with connect() as db:
        for key, draft in drafts.items():
            db.execute(
                """INSERT INTO cases VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                   ON CONFLICT (id) DO UPDATE SET case_number = excluded.case_number,
                     source_type = excluded.source_type, split = excluded.split,
                     review_status = excluded.review_status, blind_approved = excluded.blind_approved,
                     privacy_approved = excluded.privacy_approved, imported_at = excluded.imported_at""",
                (key, full[key]["case_number"], full[key]["source_type"], draft["split"],
                 draft["review_status"], draft["blind_approved"], draft["privacy_approved"], now),
            )
            for kind, text in (("full", full[key]["text"]), ("candidate", draft["text"])):
                db.execute("INSERT OR REPLACE INTO case_texts VALUES (?, ?, ?, ?)",
                           (key, kind, text, digest(text.encode("utf-8"))))
            db.execute("DELETE FROM source_spans WHERE case_id = ?", (key,))
            db.executemany(
                "INSERT INTO source_spans VALUES (?, ?, ?, ?, ?)",
                [(key, s["clean_start"], s["clean_end"], s["source_start"], s["source_end"])
                 for s in maps[key]["source_map"]],
            )
    return len(drafts)


def import_annotation(case_id: str, path: Path) -> str:
    """Stores one annotator's file as it is. It is not treated as agreed ground truth."""
    payload = _read(path)
    details = payload.get("annotation") or {}
    annotator = payload.get("annotator_id") or details.get("annotator")
    if not annotator:
        raise ValueError("בקובץ התיוג חסר שם המתייג.")
    if not payload.get("nodes"):
        raise ValueError("קובץ התיוג ריק.")
    status = payload.get("status") or details.get("status") or "draft"
    with connect() as db:
        db.execute("INSERT OR REPLACE INTO annotations VALUES (?, ?, ?, ?, ?)",
                   (case_id, annotator, status, json.dumps(payload, ensure_ascii=False), _now()))
    return annotator


def remove_case(case_id: str) -> bool:
    """Deletes a ruling with every copy in this database: texts, annotations and analyses."""
    with connect() as db:
        return db.execute("DELETE FROM cases WHERE id = ?", (case_id,)).rowcount > 0


# --- reading cases ---

def list_cases() -> list[dict]:
    with connect() as db:
        rows = db.execute(
            """SELECT c.*, d.text AS candidate_text, d.sha256 AS candidate_sha256,
                      length(f.text) AS full_chars,
                      (SELECT count(*) FROM analyses a WHERE a.case_id = c.id) AS analyses
               FROM cases c
               JOIN case_texts d ON d.case_id = c.id AND d.kind = 'candidate'
               JOIN case_texts f ON f.case_id = c.id AND f.kind = 'full'
               ORDER BY c.id"""
        ).fetchall()
    return [{**dict(row), "blind_approved": bool(row["blind_approved"]),
             "privacy_approved": bool(row["privacy_approved"])} for row in rows]


# --- analyses ---

def _write_graph(db: sqlite3.Connection, analysis_id: str, qbaf: dict) -> None:
    db.execute("DELETE FROM claims WHERE analysis_id = ?", (analysis_id,))
    db.execute("DELETE FROM relations WHERE analysis_id = ?", (analysis_id,))
    db.executemany(
        "INSERT INTO claims VALUES (?, ?, ?, ?, ?, ?, ?)",
        [(analysis_id, n["id"], n["side"], n.get("claim_he") or "",
          (n.get("evidence") or {}).get("quote_he") or "", n["final_score"], n["is_root"])
         for n in qbaf["nodes"]],
    )
    db.executemany("INSERT INTO relations VALUES (?, ?, ?, ?)",
                   [(analysis_id, e["source"], e["target"], e["type"]) for e in qbaf["edges"]])


def save_analysis(filename: str, source_text: str, result: dict, origin: str = "live",
                  analysis_id: str | None = None) -> str:
    """Saves a {qbaf, summary} result, linked to a case when the file name is a case id."""
    analysis_id = analysis_id or uuid4().hex
    key = re.sub(r"\.txt$", "", filename, flags=re.IGNORECASE)
    with connect() as db:
        case = db.execute("SELECT id FROM cases WHERE id = ?", (key,)).fetchone()
        db.execute("INSERT INTO analyses VALUES (?, ?, ?, ?, ?, ?, ?, NULL)",
                   (analysis_id, case and case["id"], filename, origin, source_text,
                    json.dumps(result, ensure_ascii=False), _now()))
        _write_graph(db, analysis_id, result["qbaf"])
    return analysis_id


def save_review(analysis_id: str, result: dict) -> bool:
    """Replaces an analysis with its reviewed graph. False when the analysis does not exist."""
    with connect() as db:
        updated = db.execute("UPDATE analyses SET result = ?, reviewed_at = ? WHERE id = ?",
                             (json.dumps(result, ensure_ascii=False), _now(), analysis_id)).rowcount
        if updated:
            _write_graph(db, analysis_id, result["qbaf"])
    return bool(updated)


def import_analysis(path: Path) -> str | None:
    """Loads a saved result file, such as AG-D08_result.json. None when it is already stored."""
    result = _read(path)
    if not isinstance(result, dict) or not {"qbaf", "summary"} <= set(result):
        raise ValueError("הקובץ אינו תוצאת ניתוח: חסרים qbaf או summary.")
    analysis_id = digest(json.dumps(result, sort_keys=True).encode("utf-8"))[:32]
    if get_analysis(analysis_id):
        return None
    name = result["qbaf"].get("document_id") or path.stem
    # The file has no source text, and the text it was run on is not known for certain.
    return save_analysis(f"{name}.txt", "", result, "import", analysis_id)


def list_analyses(limit: int = 50) -> list[dict]:
    with connect() as db:
        rows = db.execute(
            """SELECT a.id, a.case_id, c.case_number, a.filename, a.origin, a.created_at, a.reviewed_at,
                      json_extract(a.result, '$.summary.leaning_he') AS leaning_he,
                      json_extract(a.result, '$.summary.root_strength') AS root_strength,
                      (SELECT count(*) FROM claims WHERE analysis_id = a.id) AS claims,
                      (SELECT count(*) FROM relations WHERE analysis_id = a.id) AS relations
               FROM analyses a LEFT JOIN cases c ON c.id = a.case_id
               ORDER BY coalesce(a.reviewed_at, a.created_at) DESC, a.filename LIMIT ?""", (limit,)
        ).fetchall()
    return [dict(row) for row in rows]


def get_analysis(analysis_id: str) -> dict | None:
    with connect() as db:
        row = db.execute("SELECT * FROM analyses WHERE id = ?", (analysis_id,)).fetchone()
    return {**dict(row), "result": json.loads(row["result"])} if row else None


# --- command line ---

def _status() -> None:
    print(db_path())
    with connect() as db:
        for table in ("cases", "case_texts", "source_spans", "annotations", "analyses", "claims", "relations"):
            print(f"{table}: {db.execute(f'SELECT count(*) FROM {table}').fetchone()[0]}")


def main() -> None:
    parser = argparse.ArgumentParser(description="The local ArguGraph database.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("import", help="load the dataset folder").add_argument("folder", type=Path)
    commands.add_parser("import-analysis", help="load saved result files").add_argument("files", type=Path, nargs="+")
    annotation = commands.add_parser("import-annotation", help="load one annotator's file")
    annotation.add_argument("case_id")
    annotation.add_argument("file", type=Path)
    commands.add_parser("status", help="show row counts")
    commands.add_parser("remove", help="delete a ruling and everything about it").add_argument("case_id")
    args = parser.parse_args()

    try:
        if args.command == "import":
            print(f"cases loaded: {import_dataset(args.folder)}")
        elif args.command == "import-analysis":
            for file in args.files:
                print(f"{file.name}: {import_analysis(file) or 'already stored'}")
        elif args.command == "import-annotation":
            print(f"annotation by {import_annotation(args.case_id, args.file)}")
        elif args.command == "remove":
            print("removed" if remove_case(args.case_id) else "no such case")
        else:
            _status()
    except (OSError, ValueError, KeyError, TypeError, sqlite3.Error) as error:
        sys.exit(f"{type(error).__name__}: {error}")


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    main()
