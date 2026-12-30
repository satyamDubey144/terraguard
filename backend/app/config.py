"""Application configuration loaded from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    app_name: str = "TerraGuard – AI-Powered Disaster Prediction and Early Warning System"
    app_version: str = "1.0.0"
    weather_provider: str = "open-meteo"
    openweathermap_api_key: str = ""
    gee_service_account: str = ""
    gee_private_key_path: str = ""
    database_url: str = "sqlite:///./terraguard.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
