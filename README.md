# Face Attendance System

A comprehensive face recognition and attendance tracking system built with Next.js, NestJS, and FastAPI.

## Features

- **Face Recognition**: Advanced face detection and verification using face_recognition library
- **Liveness Detection**: Blink and head movement detection to prevent spoofing
- **Vector Storage**: Fast face embedding search using Qdrant vector database
- **Attendance Tracking**: Complete CRUD operations for attendance events
- **Real-time Updates**: WebSocket notifications for attendance events
- **Object Storage**: Secure face image storage with MinIO (S3-compatible)
- **Multi-role Support**: Admin, Employee, and Guard roles
- **RESTful APIs**: Well-documented API endpoints with validation
- **End-to-End Testing**: Comprehensive integration tests

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────────┐
│  Client App │ ◄─────► │  NestJS API  │ ◄─────► │  Face Service   │
│  (Next.js)  │         │   (Port 3001) │         │  (FastAPI)      │
└─────────────┘         └───────┬──────┘         └────────┬────────┘
                               │                          │
                     ┌─────────┴──────────┐     ┌────────┴────────┐
                     │                    │     │                 │
                ┌────▼────┐        ┌──────▼─┐  ┌▼──────┐  ┌──────▼───┐
                │PostgreSQL│        │WebSocket│ │ Qdrant │  │  MinIO   │
                │  (DB)   │        │         │ │(Vector)│  │(Storage) │
                └─────────┘        └─────────┘  └────────┘  └──────────┘
```

## Technology Stack

### Frontend
- **Next.js 14**: React framework for web application
- **TailwindCSS**: Utility-first CSS framework
- **Socket.IO Client**: Real-time WebSocket communication

### Backend API
- **NestJS**: Progressive Node.js framework
- **Prisma**: Type-safe database ORM
- **Socket.IO**: WebSocket server for real-time events
- **Class Validator**: Request validation

### Face Recognition Service
- **FastAPI**: Modern Python web framework
- **face_recognition**: Face detection and recognition
- **OpenCV**: Computer vision for liveness detection
- **Qdrant**: Vector database for embeddings
- **boto3**: AWS S3 SDK for MinIO integration

### Infrastructure
- **PostgreSQL**: Relational database
- **Qdrant**: Vector database
- **MinIO**: S3-compatible object storage
- **Docker & Docker Compose**: Containerization

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.9+
- Docker & Docker Compose
- 4GB+ RAM

### Installation

```bash
# Clone repository
git clone <repository-url>
cd <repository-name>

# Install dependencies
npm install

# Start all services with Docker
docker-compose up --build
```

### Initialize Database

```bash
# Generate Prisma Client
npm run db:generate -w @repo/database

# Push schema to database
npm run db:push -w @repo/database
```

### Access Services

- **Web App**: http://localhost:3000
- **API**: http://localhost:3001
- **Face Service**: http://localhost:8000
- **Face Service Docs**: http://localhost:8000/docs
- **Qdrant Dashboard**: http://localhost:6334/dashboard
- **MinIO Console**: http://localhost:9001

## Project Structure

```
.
├── apps/
│   ├── web/                    # Next.js web application
│   ├── api/                    # NestJS API service
│   │   └── src/
│   │       ├── face/           # Face recognition module
│   │       ├── attendance/     # Attendance tracking module
│   │       ├── websocket/      # WebSocket gateway
│   │       └── database/       # Prisma service
│   └── face-service/           # Python FastAPI service
│       └── app/
│           ├── routers/        # API routes
│           ├── services/       # Business logic
│           ├── models/         # Data models
│           └── utils/          # Utilities
├── packages/
│   ├── database/               # Prisma schema and client
│   ├── ui/                     # Shared React components
│   ├── types/                  # Shared TypeScript types
│   ├── eslint-config/          # ESLint configurations
│   └── tsconfig/               # TypeScript configurations
├── tests/                      # Integration tests
├── FACE_ATTENDANCE_API.md      # API documentation
└── DEPLOYMENT.md               # Deployment guide
```

## API Endpoints

### Face Management

- `POST /face/register` - Register a new face
- `POST /face/verify` - Verify a face
- `POST /face/liveness` - Check face liveness
- `PUT /face/embeddings/:id` - Update face embedding
- `DELETE /face/embeddings/:id` - Delete face embedding
- `GET /face/embeddings/user/:userId` - Get user embeddings

### Attendance

- `POST /attendance/verify-and-mark` - Verify face and mark attendance
- `POST /attendance` - Create attendance event
- `GET /attendance` - Get attendance events (with filters)
- `GET /attendance/:id` - Get attendance by ID
- `GET /attendance/user/:userId/stats` - Get user statistics

### WebSocket Events

- `subscribe-attendance` - Subscribe to attendance updates
- `attendance-event` - Receive new attendance events
- `face-verification` - Receive face verification results

## Testing

### Integration Tests

```bash
# Install test dependencies
cd tests
pip install -r requirements.txt

# Run integration tests (ensure services are running)
python integration_test.py
```

Expected output:
```
============================================================
FACE ATTENDANCE INTEGRATION TEST
============================================================

Testing health check...
✓ Health check passed

Testing face registration...
✓ Face registration passed

Testing face verification...
✓ Face verification passed

Testing attendance marking via face verification...
✓ Attendance marking passed

Testing attendance retrieval...
✓ Attendance retrieval passed

Testing user attendance statistics...
✓ User statistics passed

============================================================
✓ ALL INTEGRATION TESTS PASSED!
============================================================
```

## Development

### Local Development

```bash
# Start infrastructure services
docker-compose up db qdrant minio

# Start face service
cd apps/face-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Start NestJS API
npm run dev -w api

# Start Next.js web
npm run dev -w web
```

### Build

```bash
npm run build
```

## Documentation

- [API Documentation](./FACE_ATTENDANCE_API.md) - Complete API reference
- [Deployment Guide](./DEPLOYMENT.md) - Production deployment instructions
- [Face Service Docs](http://localhost:8000/docs) - Interactive API documentation (when running)

## Event Types

- `LOGIN` - User authentication via face
- `ATTENDANCE_IN` - Clock in
- `ATTENDANCE_OUT` - Clock out
- `GATE_ENTRY` - Security gate entry

## User Roles

- `ADMIN` - Full system access
- `EMPLOYEE` - Standard employee
- `GUARD` - Security personnel

## Security Features

- Face liveness detection (anti-spoofing)
- Secure image storage with MinIO
- Vector embeddings for privacy
- CORS protection
- Input validation
- SQL injection prevention (Prisma)

## Performance

- Face detection: ~100-300ms
- Face verification: ~50-150ms
- Liveness check: ~200-400ms
- Database queries: Optimized with indexes

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

[Your License Here]

## Support

For issues and questions:
- Check [API Documentation](./FACE_ATTENDANCE_API.md)
- Review [Deployment Guide](./DEPLOYMENT.md)
- Open a GitHub issue

## Acknowledgments

- face_recognition library by Adam Geitgey
- NestJS framework
- FastAPI framework
- Qdrant vector database
- MinIO object storage
