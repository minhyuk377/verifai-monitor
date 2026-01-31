"""Configuration settings for the monitor backend."""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""

    # Redis connection
    REDIS_URL: str = "redis://redis:6379/0"

    # TaskIQ stream configuration
    TASKIQ_STREAM_NAME: str = "taskiq"
    TASKIQ_GROUP_NAME: str = "taskiq"

    # Worker classification thresholds (in seconds)
    WORKER_ACTIVE_THRESHOLD: int = 60  # < 60s = active
    WORKER_STALE_RECENT_THRESHOLD: int = 3600  # < 1 hour = stale recent

    # WebSocket update interval (seconds)
    WS_UPDATE_INTERVAL: float = 5.0

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
