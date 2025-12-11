from fastapi import APIRouter, HTTPException, status
from app.models.schemas import (
    EmbeddingRequest, EmbeddingResponse,
    VerificationRequest, VerificationResponse,
    UpdateEmbeddingRequest, DeleteEmbeddingResponse,
    LivenessCheckRequest, LivenessCheckResponse,
    FaceDetectionResponse
)
from app.services.face_detection import face_detection_service
from app.services.liveness_detection import liveness_detection_service
from app.services.vector_store import vector_store_service
from app.services.storage import storage_service
from app.utils.image_processing import base64_to_image, image_to_bytes
from app.config import settings

router = APIRouter(prefix="/face", tags=["face"])

@router.post("/detect", response_model=FaceDetectionResponse)
async def detect_faces(request: EmbeddingRequest):
    try:
        image = base64_to_image(request.image)
        detected, face_count, locations = face_detection_service.detect_faces(image)
        
        return FaceDetectionResponse(
            detected=detected,
            face_count=face_count,
            locations=locations
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Face detection failed: {str(e)}"
        )

@router.post("/liveness", response_model=LivenessCheckResponse)
async def check_liveness(request: LivenessCheckRequest):
    try:
        image = base64_to_image(request.image)
        is_live, blink, movement, confidence = liveness_detection_service.check_liveness(image)
        
        return LivenessCheckResponse(
            is_live=is_live,
            blink_detected=blink,
            movement_detected=movement,
            confidence=confidence
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Liveness check failed: {str(e)}"
        )

@router.post("/embeddings", response_model=EmbeddingResponse)
async def create_embedding(request: EmbeddingRequest):
    try:
        image = base64_to_image(request.image)
        
        detected, face_count, _ = face_detection_service.detect_faces(image)
        if not detected or face_count != 1:
            raise ValueError("Exactly one face must be present in the image")
        
        embedding = face_detection_service.generate_embedding(image)
        
        image_bytes = image_to_bytes(image)
        s3_key = storage_service.upload_image(image_bytes, request.user_id)
        
        embedding_id = vector_store_service.add_embedding(request.user_id, embedding, s3_key)
        
        return EmbeddingResponse(
            embedding_id=embedding_id,
            user_id=request.user_id,
            s3_key=s3_key,
            message="Face embedding created successfully"
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create embedding: {str(e)}"
        )

@router.post("/verify", response_model=VerificationResponse)
async def verify_face(request: VerificationRequest):
    try:
        image = base64_to_image(request.image)
        
        detected, face_count, _ = face_detection_service.detect_faces(image)
        if not detected or face_count != 1:
            raise ValueError("Exactly one face must be present in the image")
        
        embedding = face_detection_service.generate_embedding(image)
        
        results = vector_store_service.search_embedding(embedding, limit=1)
        
        if not results:
            return VerificationResponse(
                matched=False,
                user_id=None,
                confidence=None,
                embedding_id=None
            )
        
        embedding_id, user_id, score, s3_key = results[0]
        
        matched = score >= (1.0 - settings.face_match_threshold)
        
        if matched:
            return VerificationResponse(
                matched=True,
                user_id=user_id,
                confidence=score,
                embedding_id=embedding_id
            )
        else:
            return VerificationResponse(
                matched=False,
                user_id=None,
                confidence=score,
                embedding_id=None
            )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Face verification failed: {str(e)}"
        )

@router.put("/embeddings/{embedding_id}", response_model=EmbeddingResponse)
async def update_embedding(embedding_id: str, request: UpdateEmbeddingRequest):
    try:
        scroll_result = vector_store_service.client.retrieve(
            collection_name=vector_store_service.collection_name,
            ids=[embedding_id]
        )
        
        if not scroll_result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Embedding not found"
            )
        
        old_payload = scroll_result[0].payload
        user_id = old_payload.get("user_id")
        old_s3_key = old_payload.get("s3_key")
        
        image = base64_to_image(request.image)
        
        detected, face_count, _ = face_detection_service.detect_faces(image)
        if not detected or face_count != 1:
            raise ValueError("Exactly one face must be present in the image")
        
        embedding = face_detection_service.generate_embedding(image)
        
        storage_service.delete_image(old_s3_key)
        
        image_bytes = image_to_bytes(image)
        new_s3_key = storage_service.upload_image(image_bytes, user_id)
        
        vector_store_service.delete_embedding(embedding_id)
        new_embedding_id = vector_store_service.add_embedding(user_id, embedding, new_s3_key)
        
        return EmbeddingResponse(
            embedding_id=new_embedding_id,
            user_id=user_id,
            s3_key=new_s3_key,
            message="Face embedding updated successfully"
        )
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update embedding: {str(e)}"
        )

@router.delete("/embeddings/{embedding_id}", response_model=DeleteEmbeddingResponse)
async def delete_embedding(embedding_id: str):
    try:
        scroll_result = vector_store_service.client.retrieve(
            collection_name=vector_store_service.collection_name,
            ids=[embedding_id]
        )
        
        if not scroll_result:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Embedding not found"
            )
        
        s3_key = scroll_result[0].payload.get("s3_key")
        
        storage_service.delete_image(s3_key)
        vector_store_service.delete_embedding(embedding_id)
        
        return DeleteEmbeddingResponse(
            message="Face embedding deleted successfully",
            embedding_id=embedding_id
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete embedding: {str(e)}"
        )

@router.get("/embeddings/user/{user_id}")
async def get_user_embeddings(user_id: int):
    try:
        embedding_ids = vector_store_service.get_user_embeddings(user_id)
        return {"user_id": user_id, "embedding_ids": embedding_ids}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to retrieve user embeddings: {str(e)}"
        )
