import pytest
from io import BytesIO

from hopes_sorrows.web.api.app import create_app


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")

    # Config is a process-level singleton; reset it so this test gets its own DB.
    from hopes_sorrows.core import config as config_module
    config_module._config = None

    app = create_app()
    app.config.update(TESTING=True)
    return app.test_client()


def test_main_pages_load(client):
    for path in ["/", "/app", "/info", "/stats"]:
        assert client.get(path).status_code == 200

    app_html = client.get('/app').get_data(as_text=True)
    assert 'id="text-demo-form"' in app_html
    assert 'text-demo.js' in app_html


def test_status_exposes_no_secrets(client):
    response = client.get("/api/status")
    assert response.status_code == 200
    payload = response.get_json()
    assert payload["status"] == "ok"
    assert payload["local_demo"] is True
    assert "ASSEMBLYAI_API_KEY" not in payload


def test_local_text_analysis_is_persisted(client):
    response = client.post(
        "/api/analyze_text",
        json={"text": "I feel hopeful about tomorrow and excited to grow."},
    )
    assert response.status_code == 200
    blob = response.get_json()["blobs"][0]
    assert blob["category"] == "hope"
    assert blob["analysis_source"] == "local"

    stored = client.get("/api/get_all_blobs").get_json()["blobs"]
    assert len(stored) == 1
    assert stored[0]["text"].startswith("I feel hopeful")


def test_text_validation(client):
    assert client.post("/api/analyze_text", json={"text": ""}).status_code == 400
    assert client.post("/api/analyze_text", json={"text": "x" * 2001}).status_code == 400


def test_voice_upload_explains_missing_configuration(client):
    response = client.post("/upload_audio", data={})
    assert response.status_code == 400

    response = client.post(
        "/upload_audio",
        data={"audio": (BytesIO(b"not real audio"), "sample.webm")},
        content_type="multipart/form-data",
    )
    assert response.status_code == 503
    assert response.get_json()["status"] == "configuration_error"


def test_costly_endpoints_are_rate_limited(tmp_path, monkeypatch):
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("RATE_LIMIT_PER_HOUR", "2")
    from hopes_sorrows.core import config as config_module
    config_module._config = None

    client = create_app().test_client()
    codes = [
        client.post("/api/analyze_text", json={"text": "I feel hopeful today"}).status_code
        for _ in range(3)
    ]
    assert codes == [200, 200, 429]
