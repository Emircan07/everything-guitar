import pytest

from coach import ai


@pytest.fixture(autouse=True)
def no_real_ai(tmp_path, monkeypatch):
    """Testler geliştiricinin kendi yapay zekâ ayarını okumasın."""
    monkeypatch.setattr(ai, "CONFIG", tmp_path / "ayar" / "ai.json")
