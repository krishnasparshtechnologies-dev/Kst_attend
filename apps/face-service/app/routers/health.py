from fastapi import APIRouter
from app.models.schemas import HealthResponse
from app.services.vector_store import vector_store_service
from app.services.storage import storage_service

router = APIRouter(prefix="/health", tags=["health"])

@router.get("", response_model=HealthResponse)
async def health_check():
    qdrant_connected = vector_store_service.health_check()
    s3_connected = storage_service.health_check()
    
    status = "healthy" if qdrant_connected and s3_connected else "degraded"
    
    return HealthResponse(
        status=status,
        qdrant_connected=qdrant_connected,
        s3_connected=s3_connected
    )
