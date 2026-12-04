import pytest
from fastapi.testclient import TestClient

from app.main import create_app

PAGE = "<!doctype html><title>Philosophy</title><div id=root></div>"
SOUND_PATH = "/static/audio/en/ship-of-theseus/old-ship.ogg"


@pytest.fixture
def built(tmp_path, monkeypatch):
    web = tmp_path / "web" / "dist"
    (web / "assets").mkdir(parents=True)
    (web / "index.html").write_text(PAGE, encoding="utf-8")
    (web / "assets" / "app.js").write_text("console.log('page');", encoding="utf-8")
    # The sound sits under a folder named static, as in the repo, so a careless
    # mount of that folder would make it reachable by path.
    sound = tmp_path / "static" / "audio" / "en" / "ship-of-theseus" / "old-ship.ogg"
    sound.parent.mkdir(parents=True)
    sound.write_bytes(b"sound")
    monkeypatch.setenv("PHILOSOPHY_WEB_DIR", str(web))
    monkeypatch.setenv("PHILOSOPHY_AUDIO_DIR", str(tmp_path / "static" / "audio"))
    return TestClient(create_app())


def test_built_page_is_served_at_the_site_root(built):
    response = built.get("/")

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/html")
    assert response.text == PAGE


def test_page_address_with_a_query_serves_the_same_page(built):
    response = built.get("/", params={"module": "ship-of-theseus", "mode": "no_audio"})

    assert response.status_code == 200
    assert response.text == PAGE


def test_page_assets_are_served(built):
    response = built.get("/assets/app.js")

    assert response.status_code == 200
    assert "javascript" in response.headers["content-type"]


@pytest.mark.parametrize("path", ["/api/modules", "/health"])
def test_api_still_answers_with_the_page_mounted(built, path):
    response = built.get(path)

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/json"


def test_audio_has_no_address_by_path(built):
    assert built.get(SOUND_PATH).status_code == 404


def test_page_that_is_not_built_says_how_to_build_it(tmp_path, monkeypatch):
    monkeypatch.setenv("PHILOSOPHY_WEB_DIR", str(tmp_path / "missing"))
    client = TestClient(create_app())

    response = client.get("/")

    assert response.status_code == 503
    assert "npm run build" in response.text
    assert client.get("/api/modules").status_code == 200
