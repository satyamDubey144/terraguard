"""FastAPI entry point for TerraGuard."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_db
from app.routers.api import router as api_router
from app.seed_data import seed_database_if_empty
from app.services.alert_service import seed_initial_alerts_if_empty


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    seed_database_if_empty()
    seed_initial_alerts_if_empty()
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

app.include_router(api_router)
