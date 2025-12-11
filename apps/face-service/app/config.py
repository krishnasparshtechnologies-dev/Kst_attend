from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    qdrant_host: str = "qdrant"
    qdrant_port: int = 6333
    qdrant_collection: str = "face_embeddings"
    s3_endpoint: str = "http://minio:9000"
    s3_access_key: str = "minioadmin"
    s3_secret_key: str = "minioadmin"
    s3_bucket: str = "face-images"
    s3_region: str = "us-east-1"
    face_match_threshold: float = 0.6
    
    class Config:
        env_file = ".env"

settings = Settings()
