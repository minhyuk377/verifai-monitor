"""FastAPI application for Verifai Monitor."""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import redis, taskiq, workers, tasks, websocket
from app.services.redis_service import redis_service


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan handler."""
    # Startup: initialize Redis connection
    await redis_service.connect()
    yield
    # Shutdown: close Redis connection
    await redis_service.disconnect()


app = FastAPI(
    title="Verifai Monitor",
    description="Redis/TaskIQ/Worker monitoring dashboard for Verifai",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001", "http://127.0.0.1:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(redis.router, prefix="/api/redis", tags=["Redis"])
app.include_router(taskiq.router, prefix="/api/taskiq", tags=["TaskIQ"])
app.include_router(workers.router, prefix="/api/workers", tags=["Workers"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
app.include_router(websocket.router, tags=["WebSocket"])


@app.get("/health")
async def health_check() -> dict:
    """Health check endpoint."""
    return {"status": "ok"}
