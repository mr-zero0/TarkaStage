from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # The prefix keeps unrelated machine variables such as APP_NAME out of the app's settings.
    model_config = SettingsConfigDict(env_prefix="PHILOSOPHY_")

    app_name: str = "Philosophy"
    # Anchored to the repository, so the app finds its files from any working directory.
    content_dir: Path = Path(__file__).resolve().parent.parent / "content" / "modules"
    audio_dir: Path = Path(__file__).resolve().parent.parent / "static" / "audio"
    web_dir: Path = Path(__file__).resolve().parent.parent / "web" / "dist"
