#!/bin/bash

echo "========================================"
echo "Starting Face Attendance System"
echo "========================================"
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "Creating .env file from template..."
    cp .env.example .env
    echo "✓ .env file created. Please review and update if needed."
    echo ""
fi

# Start Docker Compose services
echo "Starting Docker Compose services..."
docker-compose up -d

# Wait for services to be ready
echo ""
echo "Waiting for services to initialize..."
sleep 10

# Check service health
echo ""
echo "Checking service health..."

# Check PostgreSQL
if docker-compose exec -T db pg_isready -U postgres > /dev/null 2>&1; then
    echo "✓ PostgreSQL is ready"
else
    echo "⚠ PostgreSQL might still be starting..."
fi

# Check Qdrant
if curl -s http://localhost:6333 > /dev/null 2>&1; then
    echo "✓ Qdrant is ready"
else
    echo "⚠ Qdrant might still be starting..."
fi

# Check MinIO
if curl -s http://localhost:9000/minio/health/live > /dev/null 2>&1; then
    echo "✓ MinIO is ready"
else
    echo "⚠ MinIO might still be starting..."
fi

# Check Face Service
if curl -s http://localhost:8000/health > /dev/null 2>&1; then
    echo "✓ Face Service is ready"
else
    echo "⚠ Face Service might still be starting..."
fi

# Check API
if curl -s http://localhost:3001 > /dev/null 2>&1; then
    echo "✓ NestJS API is ready"
else
    echo "⚠ NestJS API might still be starting..."
fi

echo ""
echo "========================================"
echo "Services started!"
echo "========================================"
echo ""
echo "Access points:"
echo "- Web App: http://localhost:3000"
echo "- API: http://localhost:3001"
echo "- Face Service: http://localhost:8000"
echo "- Face Service Docs: http://localhost:8000/docs"
echo "- Qdrant Dashboard: http://localhost:6334/dashboard"
echo "- MinIO Console: http://localhost:9001"
echo ""
echo "View logs: docker-compose logs -f"
echo "Stop services: docker-compose down"
echo ""
