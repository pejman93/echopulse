"""Several people use the app at the same moment."""

from concurrent.futures import ThreadPoolExecutor

import pytest

from hopes_sorrows.data.db_manager import DatabaseManager
from hopes_sorrows.data.models import RecordingSession, Speaker

PEOPLE = 40


@pytest.fixture()
def app(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("ENABLE_TRANSFORMER_MODEL", "false")
    monkeypatch.setenv("RATE_LIMIT_PER_HOUR", "0")
    from hopes_sorrows.core import config as config_module
    monkeypatch.setattr(config_module, "_config", None)

    from hopes_sorrows.web.api.app import create_app
    return create_app()


def save(app, text):
    return app.test_client().post("/api/analyze_text", json={"text": text})


def test_everyone_can_save_at_once(app):
    texts = [f"I feel hopeful today, number {i}" for i in range(PEOPLE)]
    with ThreadPoolExecutor(16) as pool:
        saves = [pool.submit(save, app, text) for text in texts]
        reads = [pool.submit(lambda: app.test_client().get("/api/get_all_blobs")) for _ in range(10)]
    assert [s.result().status_code for s in saves] == [200] * PEOPLE
    assert [r.result().status_code for r in reads] == [200] * 10

    replies = [s.result().get_json()["blobs"][0] for s in saves]
    assert [blob["text"] for blob in replies] == texts
    assert len({blob["global_sequence"] for blob in replies}) == PEOPLE

    stored = app.test_client().get("/api/get_all_blobs").get_json()["blobs"]
    assert sorted(blob["text"] for blob in stored) == sorted(texts)


def test_app_recovers_after_a_failed_save(app, monkeypatch):
    def fail(*args, **kwargs):
        # Leaves the session with an error that only a rollback clears.
        app.db_manager.session.add(RecordingSession(session_name=None))
        app.db_manager.session.commit()

    with monkeypatch.context() as patch:
        patch.setattr(app.db_manager, "update_recording_session_stats", fail)
        assert save(app, "This one goes wrong").status_code == 500
    assert save(app, "This one works").status_code == 200


def test_voice_uploads_get_different_numbers(tmp_path):
    """Each voice upload opens its own DatabaseManager."""
    url = f"sqlite:///{tmp_path / 'voice.db'}"
    DatabaseManager(url).close()

    def upload(_):
        manager = DatabaseManager(url)
        try:
            session = manager.create_recording_session()
            manager.get_or_create_speaker(session.id, "A")
        finally:
            manager.close()

    with ThreadPoolExecutor(16) as pool:
        list(pool.map(upload, range(PEOPLE)))

    manager = DatabaseManager(url)
    names = [s.session_name for s in manager.session.query(RecordingSession)]
    numbers = sorted(s.global_sequence for s in manager.session.query(Speaker))
    manager.close()
    assert len(set(names)) == PEOPLE
    assert numbers == list(range(1, PEOPLE + 1))
