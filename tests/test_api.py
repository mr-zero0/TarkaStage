import json

import pytest
from fastapi.testclient import TestClient

from app.content import ContentError
from app.main import create_app
from test_models import valid_module


@pytest.fixture
def client(tmp_path, monkeypatch):
    # The slug differs from the id, so a lookup by id cannot pass as a lookup by slug.
    module = valid_module() | {"slug": "the-ship"}
    (tmp_path / "ship-of-theseus.json").write_text(
        json.dumps(module, ensure_ascii=False), encoding="utf-8"
    )
    monkeypatch.setenv("PHILOSOPHY_CONTENT_DIR", str(tmp_path))
    return TestClient(create_app())


def test_shipped_modules_are_listed():
    response = TestClient(create_app()).get("/api/modules")

    assert response.status_code == 200
    assert {module["id"] for module in response.json()} == {
        "ship-of-theseus",
        "stoic-control",
        "karma-and-duty",
    }


def test_list_is_given_in_the_requested_language(client):
    response = client.get("/api/modules", params={"lang": "hi"})

    assert [(module["title"], module["language"]) for module in response.json()] == [
        ("थीसियस का जहाज़", "hi")
    ]


def test_module_is_found_by_its_slug(client):
    response = client.get("/api/module", params={"slug": "the-ship", "mode": "interactive"})

    assert response.status_code == 200
    assert response.json()["id"] == "ship-of-theseus"


@pytest.mark.parametrize("slug", ["ship-of-theseus", "no-such-module"])
def test_unknown_slug_is_not_found(client, slug):
    response = client.get("/api/module", params={"slug": slug, "mode": "interactive"})

    assert response.status_code == 404
    assert "no module" in response.json()["detail"]


def test_no_audio_response_has_no_audio_reference(client):
    response = client.get("/api/module", params={"slug": "the-ship", "mode": "no_audio"})

    assert response.status_code == 200
    assert ".ogg" not in response.text
    assert "null" not in response.text
    assert all("audio" not in scene for scene in response.json()["core_steps"])


@pytest.mark.parametrize("mode", ["interactive", "audio_only"])
def test_modes_that_allow_audio_send_the_reference(client, mode):
    response = client.get("/api/module", params={"slug": "the-ship", "mode": mode})

    assert response.json()["core_steps"][0]["audio"] == "old-ship.ogg"


@pytest.mark.parametrize(
    "params",
    [
        {"slug": "the-ship"},
        {"slug": "the-ship", "mode": "silent"},
        {"slug": "the-ship", "mode": "no_audio", "lang": "xx"},
        {"mode": "no_audio"},
    ],
    ids=["no mode", "unknown mode", "unknown language", "no slug"],
)
def test_incomplete_or_unknown_request_is_refused(client, params):
    response = client.get("/api/module", params=params)

    assert response.status_code == 422
    assert ".ogg" not in response.text


def test_missing_translation_is_served_in_english_and_marked(client):
    response = client.get(
        "/api/module", params={"slug": "the-ship", "mode": "no_audio", "lang": "ta"}
    )

    body = response.json()
    assert (body["requested_language"], body["language"]) == ("ta", "en")


def test_broken_content_stops_the_app_from_starting(tmp_path, monkeypatch):
    (tmp_path / "broken.json").write_text("{ not json", encoding="utf-8")
    monkeypatch.setenv("PHILOSOPHY_CONTENT_DIR", str(tmp_path))

    with pytest.raises(ContentError, match=r"broken\.json"):
        create_app()
