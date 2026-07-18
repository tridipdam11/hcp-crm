from fastapi import APIRouter

router = APIRouter()

@router.get("/")
async def check_health():
    return {
        "status": "ok",
        "version": "0.1.0"
    }
