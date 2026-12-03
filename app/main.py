from fastapi import FastAPI

from app.config import Settings


def create_app() -> FastAPI:
    app = FastAPI(title=Settings().app_name)

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
