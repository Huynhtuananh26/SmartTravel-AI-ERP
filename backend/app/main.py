from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.routers import (
    agents_tasks,
    dashboard,
    demo,
    finance,
    hr_policies,
    payroll,
    settings_discord,
)
from app.seed import seed_initial_data


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Khởi tạo bảng SQLite (WAL mode) & nạp dữ liệu mẫu doanh nghiệp ở lần khởi động đầu tiên
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db, force_reset=False)
    finally:
        db.close()
    yield


app = FastAPI(
    title="SmartTravel AI-ERP API",
    description=(
        "Hệ thống AI-ERP Quản trị & Vận hành Công ty Lữ hành Thông minh "
        "(CEO Phạm Minh Dương, COO Huỳnh Tuấn Anh & 5 Phòng ban AI)"
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

# Đảm bảo không bao giờ lỗi CORS giữa cổng Frontend 5100 và Backend 8100
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5100",
        "http://127.0.0.1:5100",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api/v1"
app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(agents_tasks.router, prefix=API_PREFIX)
app.include_router(hr_policies.router, prefix=API_PREFIX)
app.include_router(payroll.router, prefix=API_PREFIX)
app.include_router(finance.router, prefix=API_PREFIX)
app.include_router(settings_discord.router, prefix=API_PREFIX)
app.include_router(demo.router, prefix=API_PREFIX)


@app.get("/")
def root():
    return {
        "system": settings.APP_NAME,
        "docs_url": "/docs",
        "health_url": "/api/v1/health",
        "frontend_url": "http://localhost:5100",
    }
