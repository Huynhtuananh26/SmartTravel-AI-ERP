import os
from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv

load_dotenv()

VN_TZ = timezone(timedelta(hours=7))


def now_vn() -> datetime:
    """Trả về thời gian hiện tại theo múi giờ Việt Nam (UTC+7, naive datetime cho SQLite)."""
    return datetime.now(VN_TZ).replace(tzinfo=None)


class Settings:
    APP_NAME: str = "SmartTravel AI-ERP"
    APP_VERSION: str = "1.0.0"
    DATABASE_PATH: str = os.getenv("DATABASE_PATH", "./data/smarttravel.db")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    DISCORD_WEBHOOK_URL: str = os.getenv("DISCORD_WEBHOOK_URL", "").strip()
    INITIAL_OPENING_FUND: float = 350_000_000.0


settings = Settings()
