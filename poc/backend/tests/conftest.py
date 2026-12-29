import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


@pytest.fixture(autouse=True)
def temporary_database(tmp_path, monkeypatch):
    """No test may touch the real database under data/."""
    monkeypatch.setenv("ARGUEGRAPH_DB", str(tmp_path / "test.db"))
