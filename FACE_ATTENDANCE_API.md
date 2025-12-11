# Face Attendance System API Documentation

## Overview

This system provides a comprehensive face recognition and attendance tracking solution with the following components:

- **Python FastAPI Service**: Face detection, liveness checks, and face embedding management
- **NestJS API**: Orchestration layer for attendance tracking and face verification
- **PostgreSQL**: Relational database for user and attendance data
- **Qdrant**: Vector database for face embeddings
- **MinIO**: S3-compatible object storage for face images
- **WebSocket**: Real-time attendance event notifications

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────────┐
│  Client App │ ◄─────► │  NestJS API  │ ◄─────► │  Face Service   │
│  (Web/Mobile)│         │   (Port 3001) │         │  (Port 8000)    │
└─────────────┘         └───────┬──────┘         └────────┬────────┘
                               │                          │
                     ┌─────────┴──────────┐     ┌────────┴────────┐
                     │                    │     │                 │
                ┌────▼────┐        ┌──────▼─┐  ┌▼──────┐  ┌──────▼───┐
                │PostgreSQL│        │WebSocket│ │ Qdrant │  │  MinIO   │
                │  (DB)   │        │         │ │(Vector)│  │(Storage) │
                └─────────┘        └─────────┘  └────────┘  └──────────┘
```

## API Endpoints

### Face Service (Python FastAPI)

Base URL: `http://localhost:8000`

#### 1. Health Check
```
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "qdrant_connected": true,
  "s3_connected": true
}
```

#### 2. Face Detection
```
POST /face/detect
```

**Request:**
```json
{
  "user_id": 1,
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "detected": true,
  "face_count": 1,
  "locations": [[100, 200, 300, 400]]
}
```

#### 3. Liveness Check
```
POST /face/liveness
```

**Request:**
```json
{
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "is_live": true,
  "blink_detected": true,
  "movement_detected": true,
  "confidence": 0.95
}
```

#### 4. Create Face Embedding
```
POST /face/embeddings
```

**Request:**
```json
{
  "user_id": 1,
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "embedding_id": "uuid-string",
  "user_id": 1,
  "s3_key": "faces/1/uuid.jpg",
  "message": "Face embedding created successfully"
}
```

#### 5. Verify Face
```
POST /face/verify
```

**Request:**
```json
{
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "matched": true,
  "user_id": 1,
  "confidence": 0.85,
  "embedding_id": "uuid-string"
}
```

#### 6. Update Face Embedding
```
PUT /face/embeddings/{embedding_id}
```

**Request:**
```json
{
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "embedding_id": "new-uuid-string",
  "user_id": 1,
  "s3_key": "faces/1/new-uuid.jpg",
  "message": "Face embedding updated successfully"
}
```

#### 7. Delete Face Embedding
```
DELETE /face/embeddings/{embedding_id}
```

**Response:**
```json
{
  "message": "Face embedding deleted successfully",
  "embedding_id": "uuid-string"
}
```

#### 8. Get User Embeddings
```
GET /face/embeddings/user/{user_id}
```

**Response:**
```json
{
  "user_id": 1,
  "embedding_ids": ["uuid-1", "uuid-2"]
}
```

### NestJS API

Base URL: `http://localhost:3001`

#### 1. Register Face
```
POST /face/register
```

**Request:**
```json
{
  "userId": 1,
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "success": true,
  "embeddingId": "uuid-string",
  "faceEmbedding": {
    "id": 1,
    "userId": 1,
    "embeddingId": "uuid-string",
    "s3ImageKey": "faces/1/uuid.jpg",
    "createdAt": "2025-01-01T00:00:00.000Z",
    "updatedAt": "2025-01-01T00:00:00.000Z"
  }
}
```

#### 2. Verify Face
```
POST /face/verify
```

**Request:**
```json
{
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "matched": true,
  "user_id": 1,
  "confidence": 0.85,
  "embedding_id": "uuid-string"
}
```

#### 3. Check Liveness
```
POST /face/liveness
```

**Request:**
```json
{
  "image": "base64_encoded_image"
}
```

**Response:**
```json
{
  "is_live": true,
  "blink_detected": true,
  "movement_detected": true,
  "confidence": 0.95
}
```

#### 4. Verify Face and Mark Attendance
```
POST /attendance/verify-and-mark
```

**Request:**
```json
{
  "image": "base64_encoded_image",
  "eventType": "ATTENDANCE_IN",
  "location": "Main Office"
}
```

**Response:**
```json
{
  "verification": {
    "matched": true,
    "user_id": 1,
    "confidence": 0.85
  },
  "attendance": {
    "id": 1,
    "userId": 1,
    "eventType": "ATTENDANCE_IN",
    "timestamp": "2025-01-01T09:00:00.000Z",
    "location": "Main Office",
    "confidence": 0.85,
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "John Doe",
      "role": "EMPLOYEE"
    }
  }
}
```

#### 5. Create Attendance Event
```
POST /attendance
```

**Request:**
```json
{
  "userId": 1,
  "eventType": "GATE_ENTRY",
  "location": "Gate A",
  "confidence": 0.9
}
```

**Response:**
```json
{
  "id": 2,
  "userId": 1,
  "eventType": "GATE_ENTRY",
  "timestamp": "2025-01-01T09:05:00.000Z",
  "location": "Gate A",
  "confidence": 0.9,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "role": "EMPLOYEE"
  }
}
```

#### 6. Get Attendance Events
```
GET /attendance?userId=1&eventType=ATTENDANCE_IN&startDate=2025-01-01&endDate=2025-01-31
```

**Response:**
```json
[
  {
    "id": 1,
    "userId": 1,
    "eventType": "ATTENDANCE_IN",
    "timestamp": "2025-01-01T09:00:00.000Z",
    "location": "Main Office",
    "confidence": 0.85,
    "user": {
      "id": 1,
      "email": "user@example.com",
      "name": "John Doe",
      "role": "EMPLOYEE"
    }
  }
]
```

#### 7. Get Attendance By ID
```
GET /attendance/{id}
```

**Response:**
```json
{
  "id": 1,
  "userId": 1,
  "eventType": "ATTENDANCE_IN",
  "timestamp": "2025-01-01T09:00:00.000Z",
  "location": "Main Office",
  "confidence": 0.85,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "John Doe",
    "role": "EMPLOYEE"
  }
}
```

#### 8. Get User Attendance Statistics
```
GET /attendance/user/{userId}/stats
```

**Response:**
```json
{
  "userId": 1,
  "totalEvents": 45,
  "eventsByType": [
    {
      "eventType": "ATTENDANCE_IN",
      "_count": {
        "eventType": 20
      }
    },
    {
      "eventType": "ATTENDANCE_OUT",
      "_count": {
        "eventType": 20
      }
    },
    {
      "eventType": "GATE_ENTRY",
      "_count": {
        "eventType": 5
      }
    }
  ],
  "latestEvent": {
    "id": 45,
    "userId": 1,
    "eventType": "ATTENDANCE_OUT",
    "timestamp": "2025-01-31T18:00:00.000Z",
    "location": "Main Office",
    "confidence": 0.88
  }
}
```

## WebSocket Events

Connect to: `ws://localhost:3001`

### Subscribe to Attendance Events
```javascript
socket.emit('subscribe-attendance');
```

### Unsubscribe from Attendance Events
```javascript
socket.emit('unsubscribe-attendance');
```

### Listen for Attendance Events
```javascript
socket.on('attendance-event', (data) => {
  console.log('New attendance:', data);
  // {
  //   event: 'new-attendance',
  //   data: { ...attendance object... },
  //   timestamp: '2025-01-01T09:00:00.000Z'
  // }
});
```

### Listen for Face Verification Events
```javascript
socket.on('face-verification', (data) => {
  console.log('Face verified:', data);
  // {
  //   event: 'face-verified',
  //   data: { ...verification result... },
  //   timestamp: '2025-01-01T09:00:00.000Z'
  // }
});
```

## Event Types

The system supports the following attendance event types:

- `LOGIN`: User authentication via face recognition
- `ATTENDANCE_IN`: Clock-in for work
- `ATTENDANCE_OUT`: Clock-out from work
- `GATE_ENTRY`: Entry through a secured gate

## User Roles

- `ADMIN`: Full system access
- `EMPLOYEE`: Standard employee
- `GUARD`: Security personnel

## Database Schema

### User Table
- `id`: Integer (Primary Key)
- `email`: String (Unique)
- `name`: String (Optional)
- `role`: UserRole (ADMIN | EMPLOYEE | GUARD)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### FaceEmbedding Table
- `id`: Integer (Primary Key)
- `userId`: Integer (Foreign Key)
- `embeddingId`: String (Unique)
- `s3ImageKey`: String
- `metadata`: JSON (Optional)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### AttendanceEvent Table
- `id`: Integer (Primary Key)
- `userId`: Integer (Foreign Key)
- `eventType`: AttendanceEventType
- `timestamp`: DateTime
- `location`: String (Optional)
- `confidence`: Float (Optional)
- `metadata`: JSON (Optional)

## Image Format

All image data should be base64-encoded. The system accepts:

- JPEG images
- PNG images
- Image dimensions: Recommended 640x480 or higher
- Face should be clearly visible and well-lit
- Single face per image for registration and verification

Example JavaScript code to convert image to base64:
```javascript
const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
};
```

## Error Handling

All endpoints return appropriate HTTP status codes:

- `200`: Success
- `400`: Bad Request (invalid input)
- `401`: Unauthorized (face not recognized)
- `404`: Not Found (resource doesn't exist)
- `500`: Internal Server Error

Error Response Format:
```json
{
  "statusCode": 400,
  "message": "Error description",
  "error": "Bad Request"
}
```

## Security Considerations

1. **Image Privacy**: Face images are stored in MinIO with secure access keys
2. **Vector Embeddings**: Face embeddings are stored in Qdrant, not accessible directly
3. **CORS**: Configure CORS appropriately in production
4. **Authentication**: Add JWT or OAuth2 authentication for production use
5. **HTTPS**: Use HTTPS in production environments
6. **Rate Limiting**: Implement rate limiting to prevent abuse

## Performance Optimization

1. **Face Detection**: ~100-300ms per image
2. **Liveness Check**: ~200-400ms per image
3. **Face Verification**: ~50-150ms per search
4. **Database Queries**: Indexed for optimal performance

## Monitoring

Monitor the following metrics:

1. Face recognition accuracy
2. Liveness detection false positive/negative rates
3. API response times
4. Database connection pool
5. Vector store performance
6. Object storage usage

## Troubleshooting

### Face Not Detected
- Ensure good lighting
- Face should be frontal and clearly visible
- Check image quality and resolution

### Low Confidence Scores
- Re-register face with better quality images
- Ensure consistent lighting conditions
- Update embeddings regularly

### Service Connection Issues
- Check Docker containers are running
- Verify network connectivity between services
- Check service logs for errors

## Support and Maintenance

- Regularly update face embeddings for better accuracy
- Monitor storage usage in MinIO
- Backup Qdrant data periodically
- Archive old attendance records
- Update dependencies for security patches
