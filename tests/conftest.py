import pytest


@pytest.fixture(autouse=True)
def no_real_api_keys(monkeypatch):
    """Keep tests from using the paid keys in a developer's .env file."""
    monkeypatch.setenv("ASSEMBLYAI_API_KEY", "your_assemblyai_api_key_here")
    monkeypatch.setenv("OPENAI_API_KEY", "your_openai_api_key_here")
