# Face Attendance System - Deployment Guide

## Prerequisites

- Docker 20.10+
- Docker Compose 1.29+
- Node.js 20+ (for local development)
- Python 3.9+ (for local development)
- 4GB+ RAM recommended
- 10GB+ disk space

## Quick Start with Docker Compose

### 1. Clone and Setup

```bash
git clone <repository-url>
cd <repository-name>
```

### 2. Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@db:5432/mydb?schema=public
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=mydb

# Face Service
FACE_SERVICE_URL=http://face-service:8000
QDRANT_HOST=qdrant
QDRANT_PORT=6333
S3_ENDPOINT=http://minio:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=face-images

# API
NODE_ENV=production
PORT=3001
```

### 3. Start Services

```bash
# Build and start all services
docker-compose up --build

# Or run in detached mode
docker-compose up -d --build
```

### 4. Initialize Database

```bash
# Run Prisma migrations
npm install
npm run db:generate -w @repo/database
npm run db:push -w @repo/database
```

### 5. Verify Services

Check that all services are running:

```bash
docker-compose ps
```

Expected output:
```
NAME                COMMAND                  SERVICE             STATUS              PORTS
api                 "docker-entrypoint.s…"   api                 running             0.0.0.0:3001->3001/tcp
face-service        "uvicorn main:app --…"   face-service        running             0.0.0.0:8000->8000/tcp
db                  "docker-entrypoint.s…"   db                  running             0.0.0.0:5432->5432/tcp
qdrant              "./entrypoint.sh"        qdrant              running             0.0.0.0:6333-6334->6333-6334/tcp
minio               "/usr/bin/docker-ent…"   minio               running             0.0.0.0:9000-9001->9000-9001/tcp
web                 "docker-entrypoint.s…"   web                 running             0.0.0.0:3000->3000/tcp
```

### 6. Access Services

- **Web App**: http://localhost:3000
- **NestJS API**: http://localhost:3001
- **Face Service**: http://localhost:8000
- **Face Service Docs**: http://localhost:8000/docs
- **PostgreSQL**: localhost:5432
- **Qdrant Dashboard**: http://localhost:6334/dashboard
- **MinIO Console**: http://localhost:9001

### 7. Run Integration Tests

```bash
# Install test dependencies
cd tests
pip install -r requirements.txt

# Run tests (ensure services are running)
python integration_test.py
```

## Local Development

### Prerequisites

```bash
# Install Node.js dependencies
npm install

# Install Python dependencies for face service
cd apps/face-service
pip install -r requirements.txt
cd ../..
```

### Start Services Individually

#### 1. Start Infrastructure Services

```bash
docker-compose up db qdrant minio
```

#### 2. Start Face Service

```bash
cd apps/face-service
export QDRANT_HOST=localhost
export S3_ENDPOINT=http://localhost:9000
uvicorn main:app --reload --port 8000
```

#### 3. Start NestJS API

```bash
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mydb?schema=public
export FACE_SERVICE_URL=http://localhost:8000
npm run dev -w api
```

#### 4. Start Web App

```bash
export NEXT_PUBLIC_API_URL=http://localhost:3001
npm run dev -w web
```

## Production Deployment

### Recommended Architecture

```
                    ┌──────────────┐
                    │ Load Balancer│
                    │   (nginx)    │
                    └──────┬───────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
    ┌───▼────┐       ┌────▼─────┐      ┌────▼──────┐
    │  Web   │       │   API    │      │   Face    │
    │Container│      │ Container│      │  Service  │
    └────────┘       └──────────┘      └───────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
    ┌───▼────┐       ┌────▼─────┐      ┌────▼──────┐
    │  DB    │       │  Qdrant  │      │   MinIO   │
    │(Postgres)│     │ (Vector) │      │ (Storage) │
    └────────┘       └──────────┘      └───────────┘
```

### 1. Environment Configuration

Create separate `.env.production` file:

```env
# Security - Use strong passwords in production
DATABASE_URL=postgresql://<user>:<password>@<db-host>:5432/<db-name>
POSTGRES_USER=<secure-user>
POSTGRES_PASSWORD=<secure-password>
POSTGRES_DB=<db-name>

# Face Service
FACE_SERVICE_URL=http://face-service:8000
QDRANT_HOST=qdrant
QDRANT_PORT=6333
S3_ENDPOINT=http://minio:9000
S3_ACCESS_KEY=<secure-access-key>
S3_SECRET_KEY=<secure-secret-key>
S3_BUCKET=face-images

# API
NODE_ENV=production
PORT=3001
JWT_SECRET=<secure-jwt-secret>
CORS_ORIGIN=https://yourdomain.com

# Monitoring
SENTRY_DSN=<sentry-dsn>
LOG_LEVEL=info
```

### 2. Build Production Images

```bash
# Build all images
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# Tag images for registry
docker tag face-attendance-api:latest registry.example.com/face-attendance-api:latest
docker tag face-attendance-face-service:latest registry.example.com/face-attendance-face-service:latest
docker tag face-attendance-web:latest registry.example.com/face-attendance-web:latest

# Push to registry
docker push registry.example.com/face-attendance-api:latest
docker push registry.example.com/face-attendance-face-service:latest
docker push registry.example.com/face-attendance-web:latest
```

### 3. Kubernetes Deployment (Optional)

Create Kubernetes manifests:

```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: face-attendance-api
spec:
  replicas: 3
  selector:
    matchLabels:
      app: face-attendance-api
  template:
    metadata:
      labels:
        app: face-attendance-api
    spec:
      containers:
      - name: api
        image: registry.example.com/face-attendance-api:latest
        ports:
        - containerPort: 3001
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: face-attendance-secrets
              key: database-url
        resources:
          requests:
            memory: "512Mi"
            cpu: "250m"
          limits:
            memory: "1Gi"
            cpu: "500m"
```

### 4. Database Migration

```bash
# Production migration
npm run db:deploy -w @repo/database
```

### 5. SSL/TLS Configuration

Use Let's Encrypt for SSL certificates:

```bash
# Install certbot
sudo apt-get install certbot python3-certbot-nginx

# Obtain certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Auto-renewal
sudo certbot renew --dry-run
```

### 6. Nginx Configuration

```nginx
# /etc/nginx/sites-available/face-attendance
upstream api_backend {
    server localhost:3001;
}

upstream face_service_backend {
    server localhost:8000;
}

server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # API endpoints
    location /api/ {
        proxy_pass http://api_backend/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket
    location /socket.io/ {
        proxy_pass http://api_backend/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # Web app
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }
}
```

## Monitoring and Logging

### 1. Application Logs

```bash
# View logs
docker-compose logs -f api
docker-compose logs -f face-service

# Save logs to file
docker-compose logs > logs.txt
```

### 2. Prometheus Metrics (Optional)

Add Prometheus for metrics collection:

```yaml
# docker-compose.monitoring.yml
version: '3'
services:
  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus-data:/prometheus

  grafana:
    image: grafana/grafana:latest
    ports:
      - "3030:3000"
    volumes:
      - grafana-data:/var/lib/grafana
    depends_on:
      - prometheus

volumes:
  prometheus-data:
  grafana-data:
```

### 3. Health Checks

Monitor service health:

```bash
# API health
curl http://localhost:3001/

# Face service health
curl http://localhost:8000/health

# Qdrant health
curl http://localhost:6333/

# MinIO health
curl http://localhost:9000/minio/health/live
```

## Backup and Recovery

### 1. Database Backup

```bash
# Backup
docker exec <postgres-container> pg_dump -U postgres mydb > backup.sql

# Restore
docker exec -i <postgres-container> psql -U postgres mydb < backup.sql
```

### 2. Qdrant Backup

```bash
# Backup Qdrant data
docker cp <qdrant-container>:/qdrant/storage ./qdrant-backup

# Restore
docker cp ./qdrant-backup <qdrant-container>:/qdrant/storage
```

### 3. MinIO Backup

```bash
# Backup MinIO data
docker cp <minio-container>:/data ./minio-backup

# Restore
docker cp ./minio-backup <minio-container>:/data
```

## Scaling

### Horizontal Scaling

```bash
# Scale API service
docker-compose up --scale api=3

# Scale face service
docker-compose up --scale face-service=2
```

### Load Balancing

Use nginx or a cloud load balancer to distribute traffic across multiple instances.

## Troubleshooting

### Common Issues

1. **Services won't start**
   - Check Docker logs: `docker-compose logs`
   - Verify ports are not in use: `netstat -tuln | grep <port>`
   - Ensure sufficient disk space: `df -h`

2. **Database connection errors**
   - Verify DATABASE_URL is correct
   - Check PostgreSQL is running: `docker-compose ps db`
   - Test connection: `psql $DATABASE_URL`

3. **Face recognition not working**
   - Check Qdrant is running: `curl http://localhost:6333/`
   - Verify MinIO is accessible: `curl http://localhost:9000/minio/health/live`
   - Check face service logs: `docker-compose logs face-service`

4. **High memory usage**
   - Face recognition can be memory-intensive
   - Increase Docker memory limits
   - Consider using smaller image resolutions

### Performance Tuning

1. **Database**
   - Add indexes for frequently queried fields
   - Use connection pooling
   - Regular VACUUM operations

2. **Face Service**
   - Adjust image processing settings
   - Use GPU acceleration if available
   - Cache frequently accessed embeddings

3. **API**
   - Enable response compression
   - Implement request caching
   - Use CDN for static assets

## Security Checklist

- [ ] Change all default passwords
- [ ] Enable SSL/TLS
- [ ] Implement authentication (JWT/OAuth2)
- [ ] Set up firewall rules
- [ ] Enable rate limiting
- [ ] Regular security updates
- [ ] Backup data regularly
- [ ] Monitor access logs
- [ ] Implement RBAC
- [ ] Secure API keys in secrets manager

## Support

For issues and questions:
- Check logs first
- Review API documentation
- Check GitHub issues
- Contact support team

## License

[Your License Here]
