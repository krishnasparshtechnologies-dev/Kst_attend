from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class FaceDetectionResponse(BaseModel):
    detected: bool
    face_count: int
    locations: List[List[int]]

class LivenessCheckRequest(BaseModel):
    image: str

class LivenessCheckResponse(BaseModel):
    is_live: bool
    blink_detected: bool
    movement_detected: bool
    confidence: float

class EmbeddingRequest(BaseModel):
    image: str
    user_id: int

class EmbeddingResponse(BaseModel):
    embedding_id: str
    user_id: int
    s3_key: str
    message: str

class VerificationRequest(BaseModel):
    image: str

class VerificationResponse(BaseModel):
    matched: bool
    user_id: Optional[int] = None
    confidence: Optional[float] = None
    embedding_id: Optional[str] = None

class UpdateEmbeddingRequest(BaseModel):
    image: str

class DeleteEmbeddingResponse(BaseModel):
    message: str
    embedding_id: str

class HealthResponse(BaseModel):
    status: str
    qdrant_connected: bool
    s3_connected: bool
