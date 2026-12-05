"""The cross-mode suite, server half: every shipped lesson, in every mode, through the real API.

The shipped lessons name no sound file yet. So that a No-audio answer has something to refuse,
these tests run on a copy of the shipped lessons with a sound file added for every part.
"""

import copy
import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import create_app

SHIPPED = sorted((Path(__file__).resolve().parent.parent / "content" / "modules").glob("*.json"))
LESSONS = [json.loads(path.read_text(encoding="utf-8")) for path in SHIPPED]
SLUGS = [lesson["slug"] for lesson in LESSONS]
# An empty list would skip every test below without a word.
assert SLUGS, "no shipped lessons were found"

MODES = ["interactive", "audio_only", "no_audio"]
SOUND_MODES = ["interactive", "audio_only"]
# PRD 2.2, copied by hand from docs/SPEC.md and not from the code under test.
ALLOWED = {
    "interactive": {"visuals": True, "audio": True, "captions": True},
    "audio_only": {"visuals": False, "audio": True, "captions": True},
    "no_audio": {"visuals": True, "audio": False, "captions": False},
}
# English, and a language no shipped lesson is written in yet: it is served in English.
LANGUAGES = ["en", "ta"]
SOUND = b"not real audio, only bytes to compare"
# What web/src/api/modules.ts reads from an answer. A rename here must change the page too.
PAGE_READS = {
    "slug",
    "title",
    "one_line_hook",
    "everyday_analogy",
    "language",
    "requested_language",
    "allows",
    "core_steps",
    "interactive_challenge",
}


@pytest.fixture
def client(tmp_path, monkeypatch):
    content = tmp_path / "content"
    content.mkdir()
    for path, lesson in zip(SHIPPED, LESSONS, strict=True):
        with_sound = copy.deepcopy(lesson)
        for scene in with_sound["core_steps"]:
            scene["audio"] = f"{scene['id']}.ogg"
            sound = tmp_path / "audio" / "en" / lesson["id"] / scene["audio"]
            sound.parent.mkdir(parents=True, exist_ok=True)
            sound.write_bytes(SOUND)
        (content / path.name).write_text(
            json.dumps(with_sound, ensure_ascii=False), encoding="utf-8"
        )
    monkeypatch.setenv("PHILOSOPHY_CONTENT_DIR", str(content))
    monkeypatch.setenv("PHILOSOPHY_AUDIO_DIR", str(tmp_path / "audio"))
    return TestClient(create_app())


def answer(client, slug, mode, language="en"):
    response = client.get("/api/module", params={"slug": slug, "mode": mode, "lang": language})
    assert response.status_code == 200
    return response.json()


def sound_mentions(node, path=""):
    """Every place in an answer that names sound: a key called audio, a sound address or file."""
    if isinstance(node, dict):
        for key, value in node.items():
            here = f"{path}.{key}" if path else key
            if key == "audio":
                yield here
            yield from sound_mentions(value, here)
    elif isinstance(node, list):
        for index, value in enumerate(node):
            yield from sound_mentions(value, f"{path}[{index}]")
    elif isinstance(node, str) and ("/api/audio" in node or node.endswith((".ogg", ".mp3"))):
        yield path


@pytest.mark.parametrize("mode", MODES)
@pytest.mark.parametrize("slug", SLUGS)
def test_each_mode_allows_exactly_what_the_spec_table_gives_it(client, slug, mode):
    body = answer(client, slug, mode)

    assert body["mode"] == mode
    assert body["allows"] == ALLOWED[mode]


@pytest.mark.parametrize("language", LANGUAGES)
@pytest.mark.parametrize("slug", SLUGS)
def test_no_audio_answer_names_no_sound_anywhere_though_every_part_has_a_file(
    client, slug, language
):
    body = answer(client, slug, "no_audio", language)

    # The one mention left is the rule itself, and the rule says no.
    assert list(sound_mentions(body)) == ["allows.audio"]
    assert body["allows"]["audio"] is False


@pytest.mark.parametrize("language", LANGUAGES)
@pytest.mark.parametrize("mode", SOUND_MODES)
@pytest.mark.parametrize("lesson", LESSONS, ids=SLUGS)
def test_modes_with_sound_name_an_address_for_every_part_and_the_address_answers(
    client, lesson, mode, language
):
    body = answer(client, lesson["slug"], mode, language)

    # The scene ids come from the shipped files, not from the answer under test. Both languages
    # get English sound: a language with no lessons is served in English, sound included.
    for scene, shipped in zip(body["core_steps"], lesson["core_steps"], strict=True):
        assert scene["audio"] == f"/api/audio?slug={lesson['slug']}&scene={shipped['id']}&lang=en"
        sound = client.get(scene["audio"])
        assert (sound.status_code, sound.content) == (200, SOUND)


@pytest.mark.parametrize("lesson", LESSONS, ids=SLUGS)
def test_a_mode_changes_what_is_allowed_and_the_sound_but_never_the_lesson(client, lesson):
    def lesson_only(body):
        rest = {key: value for key, value in body.items() if key not in ("mode", "allows")}
        rest["core_steps"] = [
            {key: value for key, value in scene.items() if key not in ("audio", "cues")}
            for scene in body["core_steps"]
        ]
        return rest

    interactive, audio_only, no_audio = (
        lesson_only(answer(client, lesson["slug"], mode)) for mode in MODES
    )

    assert interactive == audio_only == no_audio
    # Three empty answers would be equal too: the words are those of the shipped file.
    assert [scene["text"] for scene in no_audio["core_steps"]] == [
        scene["text"] for scene in lesson["core_steps"]
    ]


@pytest.mark.parametrize("mode", MODES)
@pytest.mark.parametrize("slug", SLUGS)
def test_every_answer_carries_the_names_the_page_reads(client, slug, mode):
    body = answer(client, slug, mode)

    assert PAGE_READS <= body.keys()
    assert body["allows"].keys() == {"visuals", "audio", "captions"}
    for scene in body["core_steps"]:
        assert {"id", "text", "visual"} <= scene.keys()
        assert scene["visual"].keys() == {"kind", "params"}
    challenge = body["interactive_challenge"]
    assert {"kind", "prompt"} <= challenge.keys()
    for option in challenge.get("options", []):
        assert {"id", "label", "feedback"} <= option.keys()


@pytest.mark.parametrize("mode", MODES)
@pytest.mark.parametrize("slug", SLUGS)
def test_a_language_with_no_lessons_is_served_in_english_in_every_mode(client, slug, mode):
    body = answer(client, slug, mode, "ta")

    assert (body["requested_language"], body["language"]) == ("ta", "en")
