from collections.abc import Iterable

from pydantic import BaseModel

from app.models import LanguageCode, Mode, PhilosophyModule, Translation


class ModeRules(BaseModel):
    visuals: bool
    audio: bool
    captions: bool


# PRD 2.2: what each mode allows. Whether the reader has switched a thing on is browser state.
MODE_RULES = {
    Mode.INTERACTIVE: ModeRules(visuals=True, audio=True, captions=True),
    Mode.AUDIO_ONLY: ModeRules(visuals=False, audio=True, captions=True),
    Mode.NO_AUDIO: ModeRules(visuals=True, audio=False, captions=False),
}


def _served_language(module: PhilosophyModule, language: LanguageCode) -> LanguageCode:
    return language if language in module.translations else LanguageCode.ENGLISH


def _translate(view: dict, translation: Translation) -> None:
    view["title"] = translation.title
    view["one_line_hook"] = translation.one_line_hook
    view["everyday_analogy"] = translation.everyday_analogy
    for scene in view["core_steps"]:
        words = translation.core_steps[scene["id"]]
        scene["text"] = words.text
        # A translated card never plays another language's sound or timing cues.
        scene.pop("audio", None)
        scene.pop("cues", None)
        if words.audio:
            scene["audio"] = words.audio
        if words.cues:
            scene["cues"] = [cue.model_dump(mode="json") for cue in words.cues]
    challenge = view["interactive_challenge"]
    challenge["prompt"] = translation.interactive_challenge.prompt
    for option in challenge.get("options", []):
        words = translation.interactive_challenge.options[option["id"]]
        option["label"] = words.label
        option["feedback"] = words.feedback
    if translation.sources is not None:
        view["sources"] = [
            source.model_dump(mode="json", exclude_none=True) for source in translation.sources
        ]
    if translation.timeline is not None:
        view["timeline"] = [
            entry.model_dump(mode="json", exclude_none=True) for entry in translation.timeline
        ]
    if translation.deeper_notes is not None:
        view["deeper_notes"] = translation.deeper_notes


def module_view(module: PhilosophyModule, mode: Mode, language: LanguageCode) -> dict:
    view = module.model_dump(mode="json", exclude_none=True, exclude={"translations"})
    served = _served_language(module, language)
    if served is not LanguageCode.ENGLISH:
        _translate(view, module.translations[served])
    rules = MODE_RULES[mode]
    if not rules.audio:
        for scene in view["core_steps"]:
            scene.pop("audio", None)
    if not rules.captions:
        for scene in view["core_steps"]:
            scene.pop("cues", None)
    return {
        "mode": mode.value,
        "allows": rules.model_dump(),
        "requested_language": language.value,
        "language": served.value,
        **view,
    }


def content_languages(modules: Iterable[PhilosophyModule]) -> list[str]:
    """The languages a reader can choose: English, plus any that a lesson is translated into."""
    translated = {language for module in modules for language in module.translations}
    return [
        language.value
        for language in LanguageCode
        if language is LanguageCode.ENGLISH or language in translated
    ]


def module_summary(module: PhilosophyModule, language: LanguageCode) -> dict:
    served = _served_language(module, language)
    words = module if served is LanguageCode.ENGLISH else module.translations[served]
    return {
        "id": module.id,
        "slug": module.slug,
        "category": module.category.value,
        "tradition": module.tradition,
        "title": words.title,
        "one_line_hook": words.one_line_hook,
        "language": served.value,
    }
