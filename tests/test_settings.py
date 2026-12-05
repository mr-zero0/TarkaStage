from fastapi.testclient import TestClient

from app.main import create_app


def test_default_app_title_is_tarkastage():
    response = TestClient(create_app()).get("/openapi.json")

    assert response.json()["info"]["title"] == "TarkaStage"


def test_app_title_comes_from_environment(monkeypatch):
    monkeypatch.setenv("PHILOSOPHY_APP_NAME", "Test Title")

    response = TestClient(create_app()).get("/openapi.json")

    assert response.json()["info"]["title"] == "Test Title"
