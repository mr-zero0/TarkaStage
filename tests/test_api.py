import json

import pytest
from fastapi.testclient import TestClient

from app.content import ContentError
from app.main import create_app
from test_models import valid_module

SOUND = b"not real audio, only bytes to compare"
ADDRESS = "/api/audio?slug=the-ship&scene=old-ship&lang=en"


@pytest.fixture
def client(tmp_path, monkeypatch):
    # The slug differs from the id, so a lookup by id cannot pass as a lookup by slug.
    module = valid_module() | {"slug": "the-ship"}
    content = tmp_path / "content"
    content.mkdir()
    (content / "ship-of-theseus.json").write_text(
        json.dumps(module, ensure_ascii=False), encoding="utf-8"
    )
    sound = tmp_path / "audio" / "en" / "ship-of-theseus" / "old-ship.ogg"
    sound.parent.mkdir(parents=True)
    sound.write_bytes(SOUND)
    monkeypatch.setenv("PHILOSOPHY_CONTENT_DIR", str(content))
    monkeypatch.setenv("PHILOSOPHY_AUDIO_DIR", str(tmp_path / "audio"))
    return TestClient(create_app())


def test_shipped_modules_are_listed():
    response = TestClient(create_app()).get("/api/modules")

    assert response.status_code == 200
    assert {
        "ship-of-theseus",
        "stoic-control",
        "karma-and-duty",
        "platos-cave",
        "golden-mean",
        "middle-way",
        "rope-and-snake",
        "wu-wei",
        "ubuntu-bond",
        "universal-rule",
        "greatest-good",
        "existential-choice",
        "socrates-question",
        "confucius-ritual",
        "buddha-impermanence",
        "shankara-nonduality",
        "descartes-doubt",
        "simone-de-beauvoir",
        "atheism-naturalism",
        "theism-sacred-order",
        "nietzsche-overcoming",
        "locke-social-contract",
        "hume-cause-and-habit",
        "diogenes-cynicism",
        "epicurus-garden",
        "skepticism-epoche",
        "agnosticism-humility",
        "secular-humanism",
        "pantheism-nature",
        "charvaka-empiricism",
        "deism-clockwork",
        "pragmatism-action",
        "rationalism-geometry",
        "phenomenology-lived",
        "nagarjuna-emptiness",
        "mahavira-anekantavada",
        "ibn-sina-floating",
        "zhuangzi-butterfly",
        "rawls-veil",
        "zera-yacob-reason",
    } == {module["id"] for module in response.json()}


def test_shipped_answers_arrive_with_their_pictures_and_setting_names_unchanged():
    response = TestClient(create_app()).get(
        "/api/module", params={"slug": "stoic-control", "mode": "no_audio"}
    )

    assert [
        option["visual"]["params"]["effort_on_mine"]
        for option in response.json()["interactive_challenge"]["options"]
    ] == [0, 100]


def test_shipped_content_lists_english_and_hindi():
    app_client = TestClient(create_app())
    response = app_client.get("/api/languages")

    assert response.status_code == 200
    assert response.json() == ["en", "hi"]

    hindi_modules = app_client.get("/api/modules", params={"lang": "hi"}).json()
    assert len(hindi_modules) == 40
    assert all(item["language"] == "hi" for item in hindi_modules)
    by_slug = {item["slug"]: item for item in hindi_modules}
    assert by_slug["ship-of-theseus"]["title"] == "थीसियस का जहाज़"
    assert by_slug["platos-cave"]["title"] == "प्लेटो की गुफा"

    tamil_modules = app_client.get("/api/modules", params={"lang": "ta"}).json()
    assert all(item["language"] == "en" for item in tamil_modules)

    lesson = app_client.get(
        "/api/module", params={"slug": "ship-of-theseus", "mode": "no_audio", "lang": "hi"}
    ).json()
    assert (lesson["requested_language"], lesson["language"]) == ("hi", "hi")
    assert lesson["title"] == "थीसियस का जहाज़"


def test_languages_with_content_are_listed(client):
    assert client.get("/api/languages").json() == ["en", "hi"]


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
    assert "/api/audio" not in response.text
    assert "null" not in response.text
    assert all("audio" not in scene for scene in response.json()["core_steps"])


@pytest.mark.parametrize("mode", ["interactive", "audio_only"])
def test_modes_that_allow_audio_send_the_address(client, mode):
    response = client.get("/api/module", params={"slug": "the-ship", "mode": mode})

    assert response.json()["core_steps"][0]["audio"] == ADDRESS


def test_address_in_an_answer_fetches_the_file(client):
    module = client.get("/api/module", params={"slug": "the-ship", "mode": "audio_only"}).json()

    response = client.get(module["core_steps"][0]["audio"])

    assert response.status_code == 200
    assert response.content == SOUND
    assert response.headers["content-type"] == "audio/ogg"


def test_part_of_a_file_can_be_fetched(client):
    response = client.get(ADDRESS, headers={"Range": "bytes=0-3"})

    assert response.status_code == 206
    assert response.content == SOUND[:4]


@pytest.mark.parametrize(
    "params",
    [
        {"slug": "the-ship", "scene": "one-plank", "lang": "en"},
        {"slug": "the-ship", "scene": "old-ship", "lang": "hi"},
        {"slug": "no-such-module", "scene": "old-ship", "lang": "en"},
        {"slug": "the-ship", "scene": "../../../content/ship-of-theseus.json", "lang": "en"},
        {"slug": "../../content", "scene": "ship-of-theseus.json", "lang": "en"},
    ],
    ids=[
        "scene names no file",
        "file not on disk in that language",
        "unknown module",
        "scene that climbs out of the folder",
        "slug that climbs out of the folder",
    ],
)
def test_audio_that_does_not_exist_is_not_found(client, params):
    response = client.get("/api/audio", params=params)

    assert response.status_code == 404


def test_audio_request_for_an_unknown_language_is_refused(client):
    response = client.get(
        "/api/audio", params={"slug": "the-ship", "scene": "old-ship", "lang": "xx"}
    )

    assert response.status_code == 422


def test_audio_endpoint_refuses_no_audio_mode_and_sets_cache_headers(client):
    refused = client.get(
        "/api/audio",
        params={"slug": "the-ship", "scene": "old-ship", "lang": "en", "mode": "no_audio"},
    )
    assert refused.status_code == 403

    allowed = client.get(
        "/api/audio",
        params={"slug": "the-ship", "scene": "old-ship", "lang": "en", "mode": "interactive"},
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("cache-control") == "public, max-age=86400"
    assert allowed.headers.get("x-content-type-options") == "nosniff"
    assert allowed.headers.get("referrer-policy") == "strict-origin-when-cross-origin"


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
