from pathlib import Path
from urllib.parse import urlencode

from app.models import LanguageCode, PhilosophyModule


def _named_file(module: PhilosophyModule, scene_id: str, language: LanguageCode) -> str | None:
    if language is LanguageCode.ENGLISH:
        return next((scene.audio for scene in module.core_steps if scene.id == scene_id), None)
    translation = module.translations.get(language)
    words = translation.core_steps.get(scene_id) if translation else None
    return words.audio if words else None


def audio_file(
    directory: Path, module: PhilosophyModule, scene_id: str, language: LanguageCode
) -> Path | None:
    name = _named_file(module, scene_id, language)
    if name is None:
        return None
    # Every path part comes from validated content or the language list, never from request text.
    path = directory / language.value / module.id / name
    return path if path.is_file() else None


def attach_audio(view: dict, module: PhilosophyModule, directory: Path) -> None:
    language = LanguageCode(view["language"])
    for scene in view["core_steps"]:
        scene.pop("audio", None)
        if view["allows"]["audio"] and audio_file(directory, module, scene["id"], language):
            query = urlencode({"slug": module.slug, "scene": scene["id"], "lang": language.value})
            scene["audio"] = f"/api/audio?{query}"
