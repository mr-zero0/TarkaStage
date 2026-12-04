from fastapi import FastAPI

from app.api import router
from app.config import Settings
from app.content import load_modules


def create_app() -> FastAPI:
    settings = Settings()
    app = FastAPI(title=settings.app_name)
    # Loaded while the app is built, not on first request: a broken content file must stop startup.
    modules = load_modules(settings.content_dir)
    app.state.modules = {module.slug: module for module in modules.values()}
    app.state.audio_dir = settings.audio_dir
    app.include_router(router)

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
