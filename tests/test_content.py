import json
import re
from pathlib import Path

import pytest

from app.audio import audio_file
from app.content import ContentError, load_modules
from app.models import LanguageCode

SHIPPED = Path(__file__).parent.parent / "content" / "modules"
AUDIO_DIR = Path(__file__).parent.parent / "static" / "audio"


@pytest.fixture(scope="module")
def shipped():
    return load_modules(SHIPPED)


def sample() -> dict:
    return json.loads((SHIPPED / "ship-of-theseus.json").read_text(encoding="utf-8"))


def write(directory: Path, name: str, data: dict) -> None:
    (directory / name).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")


def test_the_approved_starter_modules_are_shipped(shipped):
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
    } == set(shipped)


def test_shipped_cards_have_at_most_two_sentences(shipped):
    too_long = [
        f"{module.id}/{scene.id}"
        for module in shipped.values()
        for scene in module.core_steps
        if len(re.findall(r"""[.!?]+["')]*(?=\s|$)""", scene.text)) > 2
    ]

    assert too_long == []


def test_shipped_sliders_match_a_setting_of_their_visual(shipped):
    mismatched = [
        f"{module.id}/{scene.id}"
        for module in shipped.values()
        for scene in module.core_steps
        if scene.parameter
        and scene.visual.params.get(scene.parameter.name) != scene.parameter.default
    ]

    assert mismatched == []


def test_shipped_challenge_cards_have_at_most_two_sentences(shipped):
    cards = [
        (f"{module.id}/{name}", text)
        for module in shipped.values()
        for name, text in [
            ("prompt", module.interactive_challenge.prompt),
            *[
                (option.id, option.feedback)
                for option in getattr(module.interactive_challenge, "options", [])
            ],
        ]
    ]

    assert [
        name for name, text in cards if len(re.findall(r"""[.!?]+["')]*(?=\s|$)""", text)) > 2
    ] == []


def test_every_shipped_answer_shows_its_own_picture(shipped):
    # FR-1: an answer gets immediate visual feedback, so no picture may repeat the question's
    # or another answer's.
    problems = []
    for module in shipped.values():
        challenge = module.interactive_challenge
        if challenge.kind != "decision":
            continue
        question = challenge.visual or module.core_steps[-1].visual
        pictures = [option.visual for option in challenge.options]
        if None in pictures:
            problems.append(f"{module.id}: an answer has no picture")
            continue
        shown = [question.params, *[picture.params for picture in pictures]]
        if any(shown.count(params) > 1 for params in shown):
            problems.append(f"{module.id}: two pictures are the same")

    assert problems == []


def test_modules_are_returned_by_id(tmp_path):
    write(tmp_path, "ship-of-theseus.json", sample())

    modules = load_modules(tmp_path)

    assert list(modules) == ["ship-of-theseus"]
    assert modules["ship-of-theseus"].title == "The Ship of Theseus"


@pytest.mark.parametrize("broken", ["{ not json", json.dumps({"id": "broken"})])
def test_broken_file_stops_loading_and_is_named(tmp_path, broken):
    write(tmp_path, "ship-of-theseus.json", sample())
    (tmp_path / "broken.json").write_text(broken, encoding="utf-8")

    with pytest.raises(ContentError, match=r"broken\.json"):
        load_modules(tmp_path)


def test_file_that_is_not_utf8_stops_loading_and_is_named(tmp_path):
    (tmp_path / "broken.json").write_bytes(b"\xff\xfe\x00")

    with pytest.raises(ContentError, match=r"broken\.json"):
        load_modules(tmp_path)


def test_file_name_must_match_the_module_id(tmp_path):
    write(tmp_path, "another-name.json", sample())

    with pytest.raises(ContentError, match=r"another-name\.json"):
        load_modules(tmp_path)


def test_two_modules_cannot_share_a_slug(tmp_path):
    write(tmp_path, "ship-of-theseus.json", sample())
    write(tmp_path, "twin-ship.json", sample() | {"id": "twin-ship"})

    with pytest.raises(ContentError, match=r"twin-ship\.json"):
        load_modules(tmp_path)


def test_missing_folder_is_an_error(tmp_path):
    with pytest.raises(ContentError):
        load_modules(tmp_path / "missing")


def test_text_outside_ascii_survives_loading(tmp_path):
    write(tmp_path, "ship-of-theseus.json", sample() | {"title": "थीसियस का जहाज़"})

    assert load_modules(tmp_path)["ship-of-theseus"].title == "थीसियस का जहाज़"


def test_file_saved_with_a_byte_order_mark_still_loads(tmp_path):
    text = json.dumps(sample(), ensure_ascii=False)
    (tmp_path / "ship-of-theseus.json").write_text(text, encoding="utf-8-sig")

    assert list(load_modules(tmp_path)) == ["ship-of-theseus"]


def test_every_shipped_module_carries_sources_timeline_and_deeper_notes(shipped):
    missing = [
        module.id
        for module in shipped.values()
        if not module.sources or len(module.timeline or []) < 2 or not module.deeper_notes
    ]

    assert missing == []


def test_every_shipped_scene_resolves_english_audio_file_on_disk(shipped):
    missing = [
        f"{module.id}/{scene.id}"
        for module in shipped.values()
        for scene in module.core_steps
        if audio_file(AUDIO_DIR, module, scene.id, LanguageCode.ENGLISH) is None
    ]

    assert missing == []


def test_every_hindi_translated_scene_resolves_hindi_audio_file_on_disk(shipped):
    missing = [
        f"{module.id}/hi/{scene.id}"
        for module in shipped.values()
        if LanguageCode.HINDI in module.translations
        for scene in module.core_steps
        if audio_file(AUDIO_DIR, module, scene.id, LanguageCode.HINDI) is None
    ]

    assert missing == []


def test_all_shipped_hindi_translations_follow_sentence_and_deeper_rules(shipped):
    assert all(LanguageCode.HINDI in module.translations for module in shipped.values())

    sentence_end = r"""[.!?।]+["')]*(?=\s|$)"""
    too_long = []
    missing_deeper = []
    for module in shipped.values():
        hindi = module.translations.get(LanguageCode.HINDI)
        if hindi is None:
            continue
        for scene_id, scene in hindi.core_steps.items():
            if len(re.findall(sentence_end, scene.text)) > 2:
                too_long.append(f"{module.id}/hi/{scene_id}")
        if len(re.findall(sentence_end, hindi.interactive_challenge.prompt)) > 2:
            too_long.append(f"{module.id}/hi/prompt")
        for option_id, option in hindi.interactive_challenge.options.items():
            if len(re.findall(sentence_end, option.feedback)) > 2:
                too_long.append(f"{module.id}/hi/{option_id}")
        if not hindi.sources or len(hindi.timeline or []) < 2 or not hindi.deeper_notes:
            missing_deeper.append(module.id)

    assert too_long == []
    assert missing_deeper == []
