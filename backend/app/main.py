from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.api import api_router
from app.database import init_db

app = FastAPI(
    title="HCP CRM API",
    description="Backend API for HCP CRM system",
    version="0.1.0",
)

# Configure CORS (Cross-Origin Resource Sharing)
# In a production environment, restrict these origins to specific domains.
origins = [
    "http://localhost:3000",  # Next.js/Vite development
    "http://localhost:5173",  # Vite development
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API router
app.include_router(api_router, prefix="/api/v1")


@app.on_event("startup")
def startup() -> None:
    init_db()

@app.get("/")
async def root():
    return {
        "message": "Welcome to HCP CRM API",
        "docs_url": "/docs",
        "redoc_url": "/redoc",
        "status": "healthy"
    }
