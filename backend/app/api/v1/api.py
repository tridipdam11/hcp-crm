from fastapi import APIRouter
from app.api.v1.endpoints import crm, health

api_router = APIRouter()
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(crm.router, prefix="/crm", tags=["crm-agent"])
