from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse

from app.audio import attach_audio, audio_file
from app.models import LanguageCode, Mode
from app.modes import content_languages, module_summary, module_view

router = APIRouter(prefix="/api")


@router.get("/modules")
async def list_modules(
    request: Request, lang: LanguageCode = LanguageCode.ENGLISH
) -> list[dict]:
    return [module_summary(module, lang) for module in request.app.state.modules.values()]


@router.get("/languages")
async def list_languages(request: Request) -> list[str]:
    return content_languages(request.app.state.modules.values())


# mode has no default: a caller that forgets it must not receive the audio-bearing answer.
@router.get("/module")
async def get_module(
    request: Request, slug: str, mode: Mode, lang: LanguageCode = LanguageCode.ENGLISH
) -> dict:
    module = request.app.state.modules.get(slug)
    if module is None:
        raise HTTPException(status_code=404, detail=f"no module with slug '{slug}'")
    view = module_view(module, mode, lang)
    attach_audio(view, module, request.app.state.audio_dir)
    return view


@router.get("/audio")
async def get_audio(
    request: Request,
    slug: str,
    scene: str,
    lang: LanguageCode = LanguageCode.ENGLISH,
    mode: Mode | None = None,
) -> FileResponse:
    if mode is Mode.NO_AUDIO:
        raise HTTPException(status_code=403, detail="audio is disabled in no_audio mode")
    module = request.app.state.modules.get(slug)
    path = module and audio_file(request.app.state.audio_dir, module, scene, lang)
    if not path:
        raise HTTPException(status_code=404, detail="no audio for this scene in this language")
    return FileResponse(path, headers={"Cache-Control": "public, max-age=86400"})
