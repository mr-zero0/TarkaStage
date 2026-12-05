import pytest
from pydantic import ValidationError

from app.models import LanguageCode, Mode, PhilosophyModule


def assert_rejected(data: dict, at: tuple) -> None:
    with pytest.raises(ValidationError) as caught:
        PhilosophyModule.model_validate(data)

    assert at in [error["loc"] for error in caught.value.errors()]


def valid_module() -> dict:
    return {
        "id": "ship-of-theseus",
        "slug": "ship-of-theseus",
        "category": "thought",
        "tradition": "Greek",
        "title": "The Ship of Theseus",
        "one_line_hook": "If every part of a thing is replaced, is it still the same thing?",
        "everyday_analogy": (
            "You replace your bicycle's wheel, then the seat, then the handlebar. "
            "Is it still the same bicycle?"
        ),
        "core_steps": [
            {
                "id": "old-ship",
                "text": "A wooden ship sails for many years.",
                "audio": "old-ship.ogg",
                "visual": {"kind": "ship", "params": {"new_planks": 0}},
            },
            {
                "id": "one-plank",
                "text": "One old plank rots. The crew fits a new one.",
                "visual": {"kind": "ship", "params": {"new_planks": 1}},
            },
            {
                "id": "all-planks",
                "text": "Year by year, every plank is replaced.",
                "visual": {"kind": "ship", "params": {"new_planks": 30}},
                "parameter": {"name": "new_planks", "min": 0, "max": 30, "step": 1, "default": 30},
            },
        ],
        "interactive_challenge": {
            "kind": "decision",
            "prompt": "Is it still the same ship?",
            "options": [
                {
                    "id": "same-ship",
                    "label": "Yes, the same ship",
                    "feedback": "You know the ship by its story.",
                },
                {
                    "id": "new-ship",
                    "label": "No, a new ship",
                    "feedback": "You know the ship by its parts.",
                },
            ],
        },
        "translations": {
            "hi": {
                "title": "थीसियस का जहाज़",
                "one_line_hook": "अगर किसी चीज़ का हर हिस्सा बदल जाए, तो क्या वह वही चीज़ रहती है?",
                "everyday_analogy": (
                    "आप साइकिल का पहिया बदलते हैं, फिर सीट, फिर हैंडल। "
                    "क्या वह अब भी वही साइकिल है?"
                ),
                "core_steps": {
                    "old-ship": {
                        "text": "लकड़ी का एक जहाज़ कई साल तक चलता है।",
                        "audio": "old-ship.ogg",
                    },
                    "one-plank": {
                        "text": "एक पुराना तख़्ता सड़ जाता है। नाविक नया तख़्ता लगा देते हैं।",
                    },
                    "all-planks": {"text": "साल दर साल, हर तख़्ता बदल दिया जाता है।"},
                },
                "interactive_challenge": {
                    "prompt": "क्या यह अब भी वही जहाज़ है?",
                    "options": {
                        "same-ship": {
                            "label": "हाँ, वही जहाज़",
                            "feedback": "आप जहाज़ को उसकी कहानी से पहचानते हैं।",
                        },
                        "new-ship": {
                            "label": "नहीं, नया जहाज़",
                            "feedback": "आप जहाज़ को उसके हिस्सों से पहचानते हैं।",
                        },
                    },
                },
            }
        },
    }


def test_supported_languages_are_english_plus_the_22_scheduled_languages():
    assert {language.value for language in LanguageCode} == {
        "en",
        "as", "bn", "brx", "doi", "gu", "hi", "kn", "ks", "kok", "mai", "ml",
        "mni", "mr", "ne", "or", "pa", "sa", "sat", "sd", "ta", "te", "ur",
    }


def test_modes_use_the_spec_names():
    assert {mode.value for mode in Mode} == {"interactive", "audio_only", "no_audio"}


def test_valid_module_keeps_every_field():
    module = PhilosophyModule.model_validate(valid_module())

    assert module.model_dump(mode="json", exclude_none=True) == valid_module()


def test_unknown_module_field_is_rejected():
    data = valid_module()
    data["one_line_hok"] = "a misspelled key"

    assert_rejected(data, at=("one_line_hok",))


def test_unknown_scene_field_is_rejected():
    data = valid_module()
    data["core_steps"][0]["txt"] = "a misspelled key"

    assert_rejected(data, at=("core_steps", 0, "txt"))


def test_blank_text_is_rejected():
    data = valid_module()
    data["title"] = "   "

    assert_rejected(data, at=("title",))


def test_unknown_category_is_rejected():
    data = valid_module()
    data["category"] = "poet"

    assert_rejected(data, at=("category",))


def test_translation_for_unsupported_language_is_rejected():
    data = valid_module()
    data["translations"]["xx"] = data["translations"]["hi"]

    assert_rejected(data, at=("translations", "xx", "[key]"))


def test_english_translation_block_is_rejected():
    data = valid_module()
    data["translations"]["en"] = data["translations"]["hi"]

    assert_rejected(data, at=("translations",))


def module_with_scene_count(count: int) -> dict:
    data = valid_module()
    scene = data["core_steps"][0]
    data["core_steps"] = [{**scene, "id": f"scene-{number}"} for number in range(count)]
    data["translations"] = {}
    return data


@pytest.mark.parametrize("count", [2, 6])
def test_scene_count_outside_three_to_five_is_rejected(count):
    assert_rejected(module_with_scene_count(count), at=("core_steps",))


def test_five_scenes_are_accepted():
    module = PhilosophyModule.model_validate(module_with_scene_count(5))

    assert len(module.core_steps) == 5


def test_duplicate_scene_ids_are_rejected():
    data = valid_module()
    data["core_steps"][1]["id"] = data["core_steps"][0]["id"]
    data["translations"] = {}

    assert_rejected(data, at=("core_steps",))


def set_at(data: dict, path: tuple, value: object) -> None:
    for key in path[:-1]:
        data = data[key]
    data[path[-1]] = value


@pytest.mark.parametrize(
    "path",
    [
        ("id",),
        ("slug",),
        ("core_steps", 0, "id"),
        ("core_steps", 0, "visual", "kind"),
    ],
)
@pytest.mark.parametrize("value", ["../secrets", "a/b", "a\\b", "Ship Of Theseus", "ship\n", ""])
def test_unsafe_identifier_is_rejected(path, value):
    data = valid_module()
    data["translations"] = {}
    set_at(data, path, value)

    assert_rejected(data, at=path)


def test_unsafe_option_id_is_rejected():
    data = valid_module()
    data["translations"] = {}
    data["interactive_challenge"]["options"][0]["id"] = "../secrets"

    assert_rejected(data, at=("interactive_challenge", "decision", "options", 0, "id"))


@pytest.mark.parametrize(
    "value",
    ["../old-ship.ogg", "clips/old-ship.ogg", "old-ship.wav", "old-ship.ogg\n", "old-ship"],
)
def test_audio_reference_must_be_a_plain_ogg_or_mp3_file_name(value):
    data = valid_module()
    data["core_steps"][0]["audio"] = value

    assert_rejected(data, at=("core_steps", 0, "audio"))


def test_translated_audio_reference_must_be_a_plain_file_name():
    data = valid_module()
    data["translations"]["hi"]["core_steps"]["old-ship"]["audio"] = "../old-ship.ogg"

    assert_rejected(data, at=("translations", "hi", "core_steps", "old-ship", "audio"))


def test_mp3_audio_reference_is_accepted():
    data = valid_module()
    data["core_steps"][0]["audio"] = "old-ship.mp3"

    assert PhilosophyModule.model_validate(data).core_steps[0].audio == "old-ship.mp3"


def test_translation_missing_a_scene_is_rejected():
    data = valid_module()
    del data["translations"]["hi"]["core_steps"]["one-plank"]

    assert_rejected(data, at=())


def test_translation_with_an_unknown_scene_is_rejected():
    data = valid_module()
    data["translations"]["hi"]["core_steps"]["ghost-scene"] = {"text": "Extra text"}

    assert_rejected(data, at=())


def test_translation_missing_a_decision_option_is_rejected():
    data = valid_module()
    del data["translations"]["hi"]["interactive_challenge"]["options"]["new-ship"]

    assert_rejected(data, at=())


def test_translation_with_an_unknown_decision_option_is_rejected():
    data = valid_module()
    data["translations"]["hi"]["interactive_challenge"]["options"]["ghost-option"] = {
        "label": "Extra label",
        "feedback": "Extra feedback",
    }

    assert_rejected(data, at=())


def test_decision_with_one_option_is_rejected():
    data = valid_module()
    data["interactive_challenge"]["options"].pop()
    data["translations"] = {}

    assert_rejected(data, at=("interactive_challenge", "decision", "options"))


def test_duplicate_option_ids_are_rejected():
    data = valid_module()
    options = data["interactive_challenge"]["options"]
    options[1]["id"] = options[0]["id"]
    data["translations"] = {}

    assert_rejected(data, at=("interactive_challenge", "decision", "options"))


def test_unknown_challenge_kind_is_rejected():
    data = valid_module()
    data["interactive_challenge"]["kind"] = "quiz"
    data["translations"] = {}

    assert_rejected(data, at=("interactive_challenge",))


def with_pictures() -> dict:
    data = valid_module()
    challenge = data["interactive_challenge"]
    challenge["visual"] = {"kind": "ship", "params": {"new_planks": 30, "second_ship": True}}
    challenge["options"][0]["visual"] = {
        "kind": "ship",
        "params": {"new_planks": 30, "second_ship": True, "look_at": "repaired"},
    }
    challenge["options"][1]["visual"] = {"kind": "ship", "params": {"new_planks": 0}}
    return data


def test_challenge_and_its_answers_may_each_carry_a_picture():
    module = PhilosophyModule.model_validate(with_pictures())

    assert module.model_dump(mode="json", exclude_none=True) == with_pictures()


@pytest.mark.parametrize(
    "path",
    [
        ("interactive_challenge", "visual", "kind"),
        ("interactive_challenge", "options", 1, "visual", "kind"),
    ],
)
def test_challenge_picture_of_another_kind_than_the_last_scene_is_rejected(path):
    data = with_pictures()
    set_at(data, path, "seed-tree")

    assert_rejected(data, at=())


def test_misspelled_key_in_an_answer_picture_is_rejected():
    data = with_pictures()
    data["interactive_challenge"]["options"][0]["visual"]["parms"] = {}

    assert_rejected(data, at=("interactive_challenge", "decision", "options", 0, "visual", "parms"))


def slider_challenge() -> dict:
    return {
        "kind": "slider",
        "prompt": "How many planks can change before it is a new ship?",
        "slider": {"name": "new_planks", "min": 0, "max": 30, "step": 1, "default": 15},
    }


def test_slider_challenge_is_accepted():
    data = valid_module()
    data["interactive_challenge"] = slider_challenge()
    data["translations"] = {}

    module = PhilosophyModule.model_validate(data)

    assert module.interactive_challenge.slider.default == 15


@pytest.mark.parametrize("change", [{"default": 31}, {"default": -1}, {"min": 30, "max": 30}])
def test_slider_whose_default_or_range_cannot_work_is_rejected(change):
    data = valid_module()
    data["translations"] = {}
    data["core_steps"][2]["parameter"].update(change)

    assert_rejected(data, at=("core_steps", 2, "parameter"))


def test_slider_step_must_be_positive():
    data = valid_module()
    data["translations"] = {}
    data["core_steps"][2]["parameter"]["step"] = 0

    assert_rejected(data, at=("core_steps", 2, "parameter", "step"))


def test_slider_challenge_translation_with_options_is_rejected():
    data = valid_module()
    data["interactive_challenge"] = slider_challenge()

    assert_rejected(data, at=())


def test_slider_challenge_translation_needs_only_a_prompt():
    data = valid_module()
    data["interactive_challenge"] = slider_challenge()
    data["translations"]["hi"]["interactive_challenge"] = {
        "prompt": "कितने तख़्ते बदलने पर यह नया जहाज़ बन जाता है?",
    }

    module = PhilosophyModule.model_validate(data)

    assert module.translations[LanguageCode.HINDI].interactive_challenge.options == {}


def test_sources_timeline_and_deeper_notes_validate_cleanly():
    data = valid_module()
    data["sources"] = [
        {"work": "Life of Theseus", "author": "Plutarch", "period": "c. 100 CE"},
    ]
    data["timeline"] = [
      {"period": "c. 100 CE", "event": "Plutarch records the ship paradox."},
    ]
    data["deeper_notes"] = "Separates numerical identity from shared material."

    module = PhilosophyModule.model_validate(data)
    dumped = module.model_dump(mode="json", exclude_none=True)

    assert dumped["sources"] == data["sources"]
    assert dumped["timeline"] == data["timeline"]
    assert dumped["deeper_notes"] == data["deeper_notes"]


def test_empty_sources_or_timeline_is_rejected():
    for field in ("sources", "timeline"):
        data = valid_module()
        data[field] = []
        assert_rejected(data, at=(field,))


def test_audio_cue_requires_end_after_start():
    data = valid_module()
    data["translations"] = {}
    data["core_steps"][0]["cues"] = [{"text": "Hello", "start": 1.5, "end": 1.5}]

    assert_rejected(data, at=("core_steps", 0, "cues", 0))


def test_unknown_source_field_is_rejected():
    data = valid_module()
    data["sources"] = [{"work": "Life of Theseus", "publisher": "Unknown"}]

    assert_rejected(data, at=("sources", 0, "publisher"))
