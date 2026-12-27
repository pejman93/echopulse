"""Privacy page, Impressum and the consent box."""

import pytest


@pytest.fixture()
def make_client(tmp_path, monkeypatch):
    def make(**settings):
        monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
        for name in ("IMPRINT_NAME", "IMPRINT_ADDRESS", "IMPRINT_EMAIL"):
            # Empty, not deleted: a deleted value would be read from .env again.
            monkeypatch.setenv(name, settings.get(name, ""))
        from hopes_sorrows.core import config as config_module
        monkeypatch.setattr(config_module, "_config", None)
        from hopes_sorrows.web.api.app import create_app
        return create_app().test_client()
    return make


def test_contact_details_come_from_settings(make_client):
    client = make_client(
        IMPRINT_NAME="Test <Person>",
        IMPRINT_ADDRESS="Example Street 1, 12345 Example City",
        IMPRINT_EMAIL="contact@example.com",
    )
    for page in ("/impressum", "/privacy"):
        html = client.get(page).get_data(as_text=True)
        assert "Test &lt;Person&gt;" in html
        assert "Example Street 1<br>12345 Example City<br>" in html
        assert "mailto:contact@example.com" in html
        assert "not set up yet" not in html


def test_missing_contact_details_are_visible(make_client):
    assert "not set up yet" in make_client(IMPRINT_NAME="Only A Name").get("/impressum").get_data(as_text=True)


@pytest.mark.parametrize("page", ["/", "/app", "/info", "/stats", "/privacy", "/impressum"])
def test_every_page_links_to_both(make_client, page):
    html = make_client().get(page).get_data(as_text=True)
    assert 'href="/privacy"' in html
    assert 'href="/impressum"' in html


def test_consent_box_starts_empty_and_loads_first(make_client):
    html = make_client().get("/app").get_data(as_text=True)
    box = html[html.index('id="consent-checkbox"') - 40:].split(">", 1)[0]
    assert " checked" not in box
    assert html.index("js/consent.js") < html.index("js/app.js")


def test_recordings_go_to_the_eu_servers(tmp_path, monkeypatch):
    """The privacy page promises this."""
    from hopes_sorrows.analysis.audio import assembyai

    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("ASSEMBLYAI_API_KEY", "placeholder-not-a-key")
    from hopes_sorrows.core import config as config_module
    monkeypatch.setattr(config_module, "_config", None)
    monkeypatch.setattr(assembyai.aai.settings, "base_url", "https://api.assemblyai.com")
    used = []

    class FakeTranscriber:
        def __init__(self, config):
            pass

        def transcribe(self, audio_file):
            used.append(assembyai.aai.settings.base_url)
            raise RuntimeError("stop here")

    monkeypatch.setattr(assembyai.aai, "Transcriber", FakeTranscriber)
    try:
        assembyai.analyze_audio("recording.webm", use_llm=False)
    except RuntimeError:
        pass
    assert used == ["https://api.eu.assemblyai.com"]
