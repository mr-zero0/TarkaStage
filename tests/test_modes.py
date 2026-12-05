import json

import pytest

from app.models import LanguageCode, Mode, PhilosophyModule
from app.modes import MODE_RULES, content_languages, module_summary, module_view
from test_models import slider_challenge, valid_module, with_pictures


def sample(**changes) -> PhilosophyModule:
    return PhilosophyModule.model_validate(valid_module() | changes)


def test_mode_rules_match_the_prd_matrix():
    assert {mode.value: rules.model_dump() for mode, rules in MODE_RULES.items()} == {
        "interactive": {"visuals": True, "audio": True, "captions": True},
        "audio_only": {"visuals": False, "audio": True, "captions": True},
        "no_audio": {"visuals": True, "audio": False, "captions": False},
    }


@pytest.mark.parametrize("language", [LanguageCode.ENGLISH, LanguageCode.HINDI])
def test_no_audio_view_carries_no_audio_reference(language):
    view = module_view(sample(), Mode.NO_AUDIO, language)

    assert all("audio" not in scene for scene in view["core_steps"])
    assert ".ogg" not in json.dumps(view)


@pytest.mark.parametrize("mode", [Mode.INTERACTIVE, Mode.AUDIO_ONLY])
def test_modes_that_allow_audio_keep_the_reference(mode):
    view = module_view(sample(), mode, LanguageCode.ENGLISH)

    assert view["core_steps"][0]["audio"] == "old-ship.ogg"


def test_view_states_the_mode_and_what_it_allows():
    view = module_view(sample(), Mode.NO_AUDIO, LanguageCode.ENGLISH)

    assert view["mode"] == "no_audio"
    assert view["allows"] == {"visuals": True, "audio": False, "captions": False}


def test_view_holds_one_language_only():
    view = module_view(sample(), Mode.INTERACTIVE, LanguageCode.ENGLISH)

    assert "translations" not in view
    assert view["title"] == "The Ship of Theseus"


def test_english_request_is_served_in_english():
    view = module_view(sample(), Mode.INTERACTIVE, LanguageCode.ENGLISH)

    assert (view["requested_language"], view["language"]) == ("en", "en")


def test_translated_view_uses_the_translation():
    view = module_view(sample(), Mode.INTERACTIVE, LanguageCode.HINDI)
    option = view["interactive_challenge"]["options"][1]

    assert {
        "requested_language": view["requested_language"],
        "language": view["language"],
        "title": view["title"],
        "one_line_hook": view["one_line_hook"],
        "everyday_analogy": view["everyday_analogy"],
        "card": view["core_steps"][2]["text"],
        "prompt": view["interactive_challenge"]["prompt"],
        "label": option["label"],
        "feedback": option["feedback"],
    } == {
        "requested_language": "hi",
        "language": "hi",
        "title": "थीसियस का जहाज़",
        "one_line_hook": "अगर किसी चीज़ का हर हिस्सा बदल जाए, तो क्या वह वही चीज़ रहती है?",
        "everyday_analogy": (
            "आप साइकिल का पहिया बदलते हैं, फिर सीट, फिर हैंडल। "
            "क्या वह अब भी वही साइकिल है?"
        ),
        "card": "साल दर साल, हर तख़्ता बदल दिया जाता है।",
        "prompt": "क्या यह अब भी वही जहाज़ है?",
        "label": "नहीं, नया जहाज़",
        "feedback": "आप जहाज़ को उसके हिस्सों से पहचानते हैं।",
    }


def test_translated_view_never_carries_english_audio():
    data = valid_module()
    data["core_steps"][0]["audio"] = "english-only.ogg"
    data["core_steps"][1]["audio"] = "one-plank.ogg"
    module = PhilosophyModule.model_validate(data)

    view = module_view(module, Mode.INTERACTIVE, LanguageCode.HINDI)

    assert view["core_steps"][0]["audio"] == "old-ship.ogg"
    assert "audio" not in view["core_steps"][1]


def test_missing_translation_falls_back_to_english_and_says_so():
    view = module_view(sample(), Mode.INTERACTIVE, LanguageCode.TAMIL)

    assert (view["requested_language"], view["language"]) == ("ta", "en")
    assert view["title"] == "The Ship of Theseus"


def test_translated_slider_challenge_is_served():
    data = valid_module()
    data["interactive_challenge"] = slider_challenge()
    data["translations"]["hi"]["interactive_challenge"] = {
        "prompt": "कितने तख़्ते बदलने पर यह नया जहाज़ बन जाता है?",
    }
    module = PhilosophyModule.model_validate(data)

    view = module_view(module, Mode.INTERACTIVE, LanguageCode.HINDI)

    assert view["interactive_challenge"]["prompt"] == "कितने तख़्ते बदलने पर यह नया जहाज़ बन जाता है?"
    assert view["interactive_challenge"]["slider"]["default"] == 15


@pytest.mark.parametrize("language", [LanguageCode.ENGLISH, LanguageCode.HINDI])
def test_view_carries_the_challenge_pictures_in_any_language(language):
    view = module_view(PhilosophyModule.model_validate(with_pictures()), Mode.NO_AUDIO, language)
    challenge = view["interactive_challenge"]

    assert challenge["visual"] == {"kind": "ship", "params": {"new_planks": 30, "second_ship": True}}
    assert [option["visual"]["params"] for option in challenge["options"]] == [
        {"new_planks": 30, "second_ship": True, "look_at": "repaired"},
        {"new_planks": 0},
    ]


def test_answer_without_a_picture_has_no_picture_key():
    view = module_view(sample(), Mode.NO_AUDIO, LanguageCode.ENGLISH)

    assert all("visual" not in option for option in view["interactive_challenge"]["options"])


def test_content_languages_are_english_plus_every_language_a_lesson_is_translated_into():
    tamil_too = valid_module()
    tamil_too["translations"]["ta"] = tamil_too["translations"]["hi"]

    assert content_languages([sample(translations={})]) == ["en"]
    assert content_languages([sample(translations={}), sample()]) == ["en", "hi"]
    # English first, then the order of the supported-language list, whatever order lessons come in.
    assert content_languages([PhilosophyModule.model_validate(tamil_too)]) == ["en", "hi", "ta"]


def test_summary_is_given_in_the_requested_language():
    assert module_summary(sample(), LanguageCode.HINDI) == {
        "id": "ship-of-theseus",
        "slug": "ship-of-theseus",
        "category": "thought",
        "tradition": "Greek",
        "title": "थीसियस का जहाज़",
        "one_line_hook": "अगर किसी चीज़ का हर हिस्सा बदल जाए, तो क्या वह वही चीज़ रहती है?",
        "language": "hi",
    }


def test_summary_falls_back_to_english_and_says_so():
    summary = module_summary(sample(), LanguageCode.TAMIL)

    assert (summary["title"], summary["language"]) == ("The Ship of Theseus", "en")


def test_translated_view_swaps_sources_timeline_and_deeper_notes_when_present():
    data = valid_module()
    data["sources"] = [{"work": "Life of Theseus", "author": "Plutarch"}]
    data["timeline"] = [{"period": "c. 100 CE", "event": "Plutarch records the story."}]
    data["deeper_notes"] = "English deeper note."
    data["translations"]["hi"]["sources"] = [{"work": "थीसियस का जीवन", "author": "प्लूटार्क"}]
    data["translations"]["hi"]["timeline"] = [{"period": "लगभग 100 ईस्वी", "event": "प्लूटार्क ने कथा लिखी।"}]
    data["translations"]["hi"]["deeper_notes"] = "हिन्दी अतिरिक्त टिप्पणी।"
    module = PhilosophyModule.model_validate(data)

    view = module_view(module, Mode.INTERACTIVE, LanguageCode.HINDI)

    assert view["sources"] == [{"work": "थीसियस का जीवन", "author": "प्लूटार्क"}]
    assert view["timeline"] == [{"period": "लगभग 100 ईस्वी", "event": "प्लूटार्क ने कथा लिखी।"}]
    assert view["deeper_notes"] == "हिन्दी अतिरिक्त टिप्पणी।"


def test_cues_follow_the_served_language_and_are_stripped_in_no_audio():
    data = valid_module()
    data["core_steps"][0]["cues"] = [{"text": "Long ago.", "start": 0.0, "end": 1.2}]
    data["translations"]["hi"]["core_steps"]["old-ship"]["cues"] = [
        {"text": "बहुत पहले।", "start": 0.0, "end": 1.4}
    ]
    module = PhilosophyModule.model_validate(data)

    en_view = module_view(module, Mode.AUDIO_ONLY, LanguageCode.ENGLISH)
    hi_view = module_view(module, Mode.AUDIO_ONLY, LanguageCode.HINDI)
    silent_view = module_view(module, Mode.NO_AUDIO, LanguageCode.ENGLISH)

    assert en_view["core_steps"][0]["cues"] == [{"text": "Long ago.", "start": 0.0, "end": 1.2}]
    assert hi_view["core_steps"][0]["cues"] == [{"text": "बहुत पहले।", "start": 0.0, "end": 1.4}]
    assert "cues" not in silent_view["core_steps"][0]
