"""All API routes, under /api. Later features add their routers here."""

from fastapi import APIRouter, HTTPException

from app.api import chat, health

api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(chat.router)

# Without these, unknown /api paths would fall through to the frontend's static
# files and get an HTML page instead of a JSON error. Keep them last.
_ALL_METHODS = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]


@api_router.api_route("", methods=_ALL_METHODS, include_in_schema=False)
@api_router.api_route("/{path:path}", methods=_ALL_METHODS, include_in_schema=False)
def api_not_found() -> None:
    raise HTTPException(status_code=404, detail="Not found")
