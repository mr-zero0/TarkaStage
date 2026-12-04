from pathlib import Path

import pytest

from app.audio import attach_audio, audio_file
from app.models import LanguageCode, Mode, PhilosophyModule
from app.modes import module_view
from test_models import valid_module


def sample() -> PhilosophyModule:
    return PhilosophyModule.model_validate(valid_module())


def put(directory: Path, language: str, name: str) -> Path:
    path = directory / language / "ship-of-theseus" / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"sound")
    return path


def served(directory: Path, mode: Mode, language: LanguageCode) -> dict:
    module = sample()
    view = module_view(module, mode, language)
    attach_audio(view, module, directory)
    return view


def test_named_file_on_disk_is_found(tmp_path):
    path = put(tmp_path, "en", "old-ship.ogg")

    assert audio_file(tmp_path, sample(), "old-ship", LanguageCode.ENGLISH) == path


def test_named_file_missing_from_disk_is_not_found(tmp_path):
    assert audio_file(tmp_path, sample(), "old-ship", LanguageCode.ENGLISH) is None


def test_file_the_content_does_not_name_is_ignored(tmp_path):
    put(tmp_path, "en", "one-plank.ogg")

    assert audio_file(tmp_path, sample(), "one-plank", LanguageCode.ENGLISH) is None


def test_each_language_uses_its_own_folder(tmp_path):
    put(tmp_path, "en", "old-ship.ogg")

    assert audio_file(tmp_path, sample(), "old-ship", LanguageCode.HINDI) is None


def test_translation_names_its_own_file(tmp_path):
    data = valid_module()
    data["translations"]["hi"]["core_steps"]["old-ship"]["audio"] = "purana-jahaz.mp3"
    module = PhilosophyModule.model_validate(data)
    path = put(tmp_path, "hi", "purana-jahaz.mp3")

    assert audio_file(tmp_path, module, "old-ship", LanguageCode.HINDI) == path


@pytest.mark.parametrize(
    ("scene_id", "language"),
    [("old-ship", LanguageCode.TAMIL), ("no-such-scene", LanguageCode.ENGLISH)],
    ids=["language without a translation", "unknown scene"],
)
def test_nothing_is_found_for_what_the_module_does_not_have(tmp_path, scene_id, language):
    put(tmp_path, "en", "old-ship.ogg")
    put(tmp_path, "ta", "old-ship.ogg")

    assert audio_file(tmp_path, sample(), scene_id, language) is None


@pytest.mark.parametrize("mode", [Mode.INTERACTIVE, Mode.AUDIO_ONLY])
def test_answer_carries_the_address_of_a_file_on_disk(tmp_path, mode):
    put(tmp_path, "en", "old-ship.ogg")

    view = served(tmp_path, mode, LanguageCode.ENGLISH)

    assert view["core_steps"][0]["audio"] == "/api/audio?slug=ship-of-theseus&scene=old-ship&lang=en"


def test_answer_leaves_out_a_file_that_is_not_on_disk(tmp_path):
    view = served(tmp_path, Mode.INTERACTIVE, LanguageCode.ENGLISH)

    assert all("audio" not in scene for scene in view["core_steps"])


def test_no_audio_answer_has_no_address_even_with_the_file_on_disk(tmp_path):
    put(tmp_path, "en", "old-ship.ogg")

    view = served(tmp_path, Mode.NO_AUDIO, LanguageCode.ENGLISH)

    assert all("audio" not in scene for scene in view["core_steps"])


def test_hindi_answer_gets_hindi_sound(tmp_path):
    put(tmp_path, "hi", "old-ship.ogg")

    view = served(tmp_path, Mode.INTERACTIVE, LanguageCode.HINDI)

    assert view["core_steps"][0]["audio"] == "/api/audio?slug=ship-of-theseus&scene=old-ship&lang=hi"


def test_hindi_answer_never_gets_english_sound(tmp_path):
    put(tmp_path, "en", "old-ship.ogg")

    view = served(tmp_path, Mode.INTERACTIVE, LanguageCode.HINDI)

    assert all("audio" not in scene for scene in view["core_steps"])


def test_sound_follows_the_language_served(tmp_path):
    put(tmp_path, "en", "old-ship.ogg")

    view = served(tmp_path, Mode.INTERACTIVE, LanguageCode.TAMIL)

    assert view["language"] == "en"
    assert view["core_steps"][0]["audio"] == "/api/audio?slug=ship-of-theseus&scene=old-ship&lang=en"
