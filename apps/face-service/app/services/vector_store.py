from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from qdrant_client.http import models
import numpy as np
from typing import List, Optional, Tuple
import uuid
from app.config import settings

class VectorStoreService:
    def __init__(self):
        self.client = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
        self.collection_name = settings.qdrant_collection
        self._ensure_collection()
    
    def _ensure_collection(self):
        collections = self.client.get_collections().collections
        collection_names = [col.name for col in collections]
        
        if self.collection_name not in collection_names:
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(size=128, distance=Distance.COSINE)
            )
    
    def add_embedding(self, user_id: int, embedding: np.ndarray, s3_key: str) -> str:
        embedding_id = str(uuid.uuid4())
        
        point = PointStruct(
            id=embedding_id,
            vector=embedding.tolist(),
            payload={
                "user_id": user_id,
                "s3_key": s3_key
            }
        )
        
        self.client.upsert(
            collection_name=self.collection_name,
            points=[point]
        )
        
        return embedding_id
    
    def search_embedding(self, embedding: np.ndarray, limit: int = 1) -> List[Tuple[str, int, float, str]]:
        search_result = self.client.search(
            collection_name=self.collection_name,
            query_vector=embedding.tolist(),
            limit=limit
        )
        
        results = []
        for hit in search_result:
            embedding_id = hit.id
            user_id = hit.payload.get("user_id")
            s3_key = hit.payload.get("s3_key")
            score = hit.score
            results.append((embedding_id, user_id, score, s3_key))
        
        return results
    
    def delete_embedding(self, embedding_id: str):
        self.client.delete(
            collection_name=self.collection_name,
            points_selector=models.PointIdsList(
                points=[embedding_id]
            )
        )
    
    def get_user_embeddings(self, user_id: int) -> List[str]:
        scroll_result = self.client.scroll(
            collection_name=self.collection_name,
            scroll_filter=models.Filter(
                must=[
                    models.FieldCondition(
                        key="user_id",
                        match=models.MatchValue(value=user_id)
                    )
                ]
            )
        )
        
        embedding_ids = [point.id for point in scroll_result[0]]
        return embedding_ids
    
    def health_check(self) -> bool:
        try:
            collections = self.client.get_collections()
            return True
        except Exception:
            return False

vector_store_service = VectorStoreService()
