"""FastAPI entry point for TerraGuard."""

from contextlib import asynccontextmanager
from threading import Lock
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers.api import router as api_router
from app.seed_data import seed_database_if_empty
from app.services.alert_service import seed_initial_alerts_if_empty

_init_lock = Lock()
_db_initialized = False


def ensure_initialized() -> None:
    """Idempotently initialize and seed the SQLite database (safe for serverless cold starts)."""
    global _db_initialized
    if _db_initialized:
        return
    with _init_lock:
        if not _db_initialized:
            init_db()
            seed_database_if_empty()
            seed_initial_alerts_if_empty()
            _db_initialized = True


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_initialized()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="AI-Powered Weather, Satellite Intelligence & Natural Disaster Early Warning System",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def init_db_middleware(request: Request, call_next):
    ensure_initialized()
    return await call_next(request)


@app.get("/")
async def root():
    return {"service": settings.app_name, "version": settings.app_version, "status": "ok"}


app.include_router(api_router)
