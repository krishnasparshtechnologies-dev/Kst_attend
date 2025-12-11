import boto3
from botocore.client import Config
from botocore.exceptions import ClientError
from typing import Optional
import uuid
from app.config import settings

class StorageService:
    def __init__(self):
        self.s3_client = boto3.client(
            's3',
            endpoint_url=settings.s3_endpoint,
            aws_access_key_id=settings.s3_access_key,
            aws_secret_access_key=settings.s3_secret_key,
            config=Config(signature_version='s3v4'),
            region_name=settings.s3_region
        )
        self.bucket_name = settings.s3_bucket
        self._ensure_bucket()
    
    def _ensure_bucket(self):
        try:
            self.s3_client.head_bucket(Bucket=self.bucket_name)
        except ClientError:
            self.s3_client.create_bucket(Bucket=self.bucket_name)
    
    def upload_image(self, image_data: bytes, user_id: int) -> str:
        key = f"faces/{user_id}/{uuid.uuid4()}.jpg"
        
        self.s3_client.put_object(
            Bucket=self.bucket_name,
            Key=key,
            Body=image_data,
            ContentType='image/jpeg'
        )
        
        return key
    
    def get_signed_url(self, key: str, expiration: int = 3600) -> str:
        url = self.s3_client.generate_presigned_url(
            'get_object',
            Params={'Bucket': self.bucket_name, 'Key': key},
            ExpiresIn=expiration
        )
        return url
    
    def delete_image(self, key: str):
        self.s3_client.delete_object(
            Bucket=self.bucket_name,
            Key=key
        )
    
    def health_check(self) -> bool:
        try:
            self.s3_client.head_bucket(Bucket=self.bucket_name)
            return True
        except Exception:
            return False

storage_service = StorageService()
