"""Rebuilds sample_response.json. Run from poc/backend: python examples/build_response.py"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

from qbaf_analysis import analyze_qbaf  # noqa: E402

raw = json.loads((HERE / "sample_input.json").read_text(encoding="utf-8"))
text = (HERE / "sample_ruling.txt").read_text(encoding="utf-8")
out = json.dumps(analyze_qbaf(raw, text), ensure_ascii=False, indent=2)
(HERE / "sample_response.json").write_text(out + "\n", encoding="utf-8")
