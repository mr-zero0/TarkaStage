from fastapi import FastAPI, Request
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles

from app.api import router
from app.config import Settings
from app.content import load_modules
from app.seo import router as seo_router

PAGE_NOT_BUILT = "The page is not built yet. In the web folder run: npm ci, then npm run build."


def create_app() -> FastAPI:
    settings = Settings()
    app = FastAPI(title=settings.app_name)
    # Loaded while the app is built, not on first request: a broken content file must stop startup.
    modules = load_modules(settings.content_dir)
    app.state.modules = {module.slug: module for module in modules.values()}
    app.state.audio_dir = settings.audio_dir
    app.state.web_dir = settings.web_dir
    app.include_router(router)
    app.include_router(seo_router)

    @app.middleware("http")
    async def add_security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    if (settings.web_dir / "index.html").is_file():
        # Mounted last: routes are tried in order, so /api and /health answer first.
        app.mount("/", StaticFiles(directory=settings.web_dir, html=True), name="web")
    else:

        @app.get("/", response_class=PlainTextResponse, status_code=503)
        async def page_not_built() -> str:
            return PAGE_NOT_BUILT

    return app


app = create_app()
