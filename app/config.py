from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # The prefix keeps unrelated machine variables such as APP_NAME out of the app's settings.
    model_config = SettingsConfigDict(env_prefix="PHILOSOPHY_")

    app_name: str = "Philosophy"
