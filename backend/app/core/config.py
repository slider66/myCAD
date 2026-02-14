from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    PROJECT_NAME: str = "MyCAD Vision Engine"
    API_V1_STR: str = "/api/v1"
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "https://merle.es"]
    GEMINI_API_KEY: str | None = None

    class Config:
        env_file = ".env"

@lru_cache
def get_settings():
    return Settings()
