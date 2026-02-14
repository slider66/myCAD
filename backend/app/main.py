"""
MyCAD Vision Engine
Author: A.Merle 2026
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    description="Microservice for converting images to DXF using OpenCV",
)

# Set all CORS enabled origins
if settings.CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

@app.get("/")
def root():
    return {"message": "MyCAD Vision Engine is running", "docs": "/docs"}

# Import and include routers here later
from app.api import routes
app.include_router(routes.router, prefix=settings.API_V1_STR)

