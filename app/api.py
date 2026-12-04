from fastapi import APIRouter, HTTPException, Request

from app.models import LanguageCode, Mode
from app.modes import module_summary, module_view

router = APIRouter(prefix="/api")


@router.get("/modules")
async def list_modules(
    request: Request, lang: LanguageCode = LanguageCode.ENGLISH
) -> list[dict]:
    return [module_summary(module, lang) for module in request.app.state.modules.values()]


# mode has no default: a caller that forgets it must not receive the audio-bearing answer.
@router.get("/module")
async def get_module(
    request: Request, slug: str, mode: Mode, lang: LanguageCode = LanguageCode.ENGLISH
) -> dict:
    module = request.app.state.modules.get(slug)
    if module is None:
        raise HTTPException(status_code=404, detail=f"no module with slug '{slug}'")
    return module_view(module, mode, lang)
