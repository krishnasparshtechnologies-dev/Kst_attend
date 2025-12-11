# Deployment Architecture

## Overview

The Multi-Role Attendance Platform is designed for cloud-native deployment with high availability, scalability, and disaster recovery capabilities. This document outlines the infrastructure topology, deployment strategies, and operational procedures.

## Cloud Infrastructure

### Supported Cloud Providers

- **Primary**: AWS, Google Cloud Platform (GCP), Azure
- **Alternative**: DigitalOcean, Linode (for smaller deployments)
- **Hybrid**: On-premises with cloud backup

### Reference Architecture (AWS)

```
┌─────────────────────────────────────────────────────────────────┐
│                         Route 53 (DNS)                           │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CloudFront CDN + WAF                          │
│                  (Static Assets, DDoS Protection)                │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                Application Load Balancer (ALB)                   │
│              (SSL Termination, Path-based Routing)               │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│   EKS Cluster (Primary)  │  │  EKS Cluster (Secondary) │
│   Availability Zone 1    │  │   Availability Zone 2    │
│                          │  │                          │
│  ┌────────────────────┐  │  │  ┌────────────────────┐  │
│  │  Web App Pods      │  │  │  │  Web App Pods      │  │
│  │  (Next.js)         │  │  │  │  (Next.js)         │  │
│  │  Min: 3, Max: 20   │  │  │  │  Min: 3, Max: 20   │  │
│  └────────────────────┘  │  │  └────────────────────┘  │
│                          │  │                          │
│  ┌────────────────────┐  │  │  ┌────────────────────┐  │
│  │  API Pods          │  │  │  │  API Pods          │  │
│  │  (NestJS)          │  │  │  │  (NestJS)          │  │
│  │  Min: 5, Max: 50   │  │  │  │  Min: 5, Max: 50   │  │
│  └────────────────────┘  │  │  └────────────────────┘  │
│                          │  │                          │
│  ┌────────────────────┐  │  │  ┌────────────────────┐  │
│  │ Face Service Pods  │  │  │  │ Face Service Pods  │  │
│  │ (Python + GPU)     │  │  │  │ (Python + GPU)     │  │
│  │  Min: 2, Max: 10   │  │  │  │  Min: 2, Max: 10   │  │
│  └────────────────────┘  │  │  └────────────────────┘  │
└──────────────────────────┘  └──────────────────────────┘
            │                           │
            └───────────┬───────────────┘
                        │
        ┌───────────────┼───────────────┐
        │               │               │
        ▼               ▼               ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│ RDS Primary  │ │ ElastiCache  │ │   RabbitMQ   │
│ PostgreSQL   │ │    Redis     │ │   (Amazon    │
│ Multi-AZ     │ │   Cluster    │ │     MQ)      │
│              │ │              │ │              │
│ ┌──────────┐ │ │ ┌──────────┐ │ │ ┌──────────┐ │
│ │Read      │ │ │ │ Primary  │ │ │ │ Primary  │ │
│ │Replicas  │ │ │ │ + Replica│ │ │ │ + Standby│ │
│ └──────────┘ │ │ └──────────┘ │ │ └──────────┘ │
└──────────────┘ └──────────────┘ └──────────────┘
        │
        ▼
┌──────────────────────────────────────────────┐
│         S3 (Object Storage)                  │
│  - Face embeddings                           │
│  - Profile photos                            │
│  - Attendance images                         │
│  - Generated reports                         │
│  - Backups                                   │
└──────────────────────────────────────────────┘
```

## Kubernetes Cluster Configuration

### Cluster Specifications

**Production Cluster**
- **Node Pool 1 (General Workloads)**:
  - Instance Type: t3.large (2 vCPU, 8GB RAM)
  - Min Nodes: 3
  - Max Nodes: 20
  - Auto-scaling: Enabled
  
- **Node Pool 2 (GPU Workloads)**:
  - Instance Type: g4dn.xlarge (4 vCPU, 16GB RAM, NVIDIA T4)
  - Min Nodes: 1
  - Max Nodes: 5
  - Auto-scaling: Enabled
  - Dedicated for Face Service

- **Node Pool 3 (Stateful Services)**:
  - Instance Type: r5.large (2 vCPU, 16GB RAM)
  - Min Nodes: 2
  - Max Nodes: 5
  - For Redis, RabbitMQ (if not using managed services)

### Namespace Organization

```
attendance-platform/
├── production/
│   ├── web-app
│   ├── api
│   ├── face-service
│   ├── workers
│   ├── monitoring
│   └── ingress
├── staging/
│   └── [same structure]
└── development/
    └── [same structure]
```

## Container Orchestration

### Deployment Manifests

#### Web Application (Next.js)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-app
  namespace: production
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: web-app
  template:
    metadata:
      labels:
        app: web-app
        version: v1.0.0
    spec:
      containers:
      - name: web-app
        image: attendance-platform/web-app:1.0.0
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: API_URL
          valueFrom:
            configMapKeyRef:
              name: app-config
              key: api_url
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secrets
              key: connection_string
        resources:
          requests:
            cpu: 500m
            memory: 512Mi
          limits:
            cpu: 1000m
            memory: 1Gi
        livenessProbe:
          httpGet:
            path: /api/health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /api/ready
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: web-app-service
  namespace: production
spec:
  type: ClusterIP
  selector:
    app: web-app
  ports:
  - port: 80
    targetPort: 3000
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web-app-hpa
  namespace: production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web-app
  minReplicas: 3
  maxReplicas: 20
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

#### API Service (NestJS)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-service
  namespace: production
spec:
  replicas: 5
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 2
      maxUnavailable: 1
  selector:
    matchLabels:
      app: api-service
  template:
    metadata:
      labels:
        app: api-service
        version: v1.0.0
    spec:
      containers:
      - name: api-service
        image: attendance-platform/api-service:1.0.0
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secrets
              key: connection_string
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: redis-secrets
              key: connection_string
        - name: RABBITMQ_URL
          valueFrom:
            secretKeyRef:
              name: rabbitmq-secrets
              key: connection_string
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: app-secrets
              key: jwt_secret
        resources:
          requests:
            cpu: 1000m
            memory: 1Gi
          limits:
            cpu: 2000m
            memory: 2Gi
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-service-hpa
  namespace: production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-service
  minReplicas: 5
  maxReplicas: 50
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

#### Face Recognition Service (Python)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: face-service
  namespace: production
spec:
  replicas: 2
  selector:
    matchLabels:
      app: face-service
  template:
    metadata:
      labels:
        app: face-service
        version: v1.0.0
    spec:
      nodeSelector:
        workload: gpu
      tolerations:
      - key: nvidia.com/gpu
        operator: Exists
        effect: NoSchedule
      containers:
      - name: face-service
        image: attendance-platform/face-service:1.0.0
        ports:
        - containerPort: 8000
        env:
        - name: ENVIRONMENT
          value: "production"
        - name: MODEL_PATH
          value: "/models"
        - name: S3_BUCKET
          valueFrom:
            configMapKeyRef:
              name: app-config
              key: s3_bucket
        - name: AWS_ACCESS_KEY_ID
          valueFrom:
            secretKeyRef:
              name: aws-secrets
              key: access_key_id
        - name: AWS_SECRET_ACCESS_KEY
          valueFrom:
            secretKeyRef:
              name: aws-secrets
              key: secret_access_key
        resources:
          requests:
            cpu: 2000m
            memory: 4Gi
            nvidia.com/gpu: 1
          limits:
            cpu: 4000m
            memory: 8Gi
            nvidia.com/gpu: 1
        volumeMounts:
        - name: model-storage
          mountPath: /models
        livenessProbe:
          httpGet:
            path: /health
            port: 8000
          initialDelaySeconds: 60
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /health/ready
            port: 8000
          initialDelaySeconds: 30
          periodSeconds: 10
      volumes:
      - name: model-storage
        persistentVolumeClaim:
          claimName: face-service-models-pvc
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: face-service-hpa
  namespace: production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: face-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 60
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 70
```

### Ingress Configuration

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: main-ingress
  namespace: production
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/rate-limit: "100"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
    nginx.ingress.kubernetes.io/proxy-body-size: "10m"
spec:
  tls:
  - hosts:
    - api.attendance.example.com
    - app.attendance.example.com
    secretName: attendance-tls
  rules:
  - host: app.attendance.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: web-app-service
            port:
              number: 80
  - host: api.attendance.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: api-service
            port:
              number: 3000
      - path: /face
        pathType: Prefix
        backend:
          service:
            name: face-service
            port:
              number: 8000
```

## Database Configuration

### PostgreSQL (AWS RDS)

**Instance Specifications:**
- Instance Class: db.r5.xlarge (4 vCPU, 32GB RAM)
- Storage: 500GB SSD (gp3)
- Multi-AZ: Enabled
- Backup Retention: 30 days
- Automated Backups: Daily at 3 AM UTC
- Maintenance Window: Sunday 4-5 AM UTC

**Read Replicas:**
- Count: 2
- Instance Class: db.r5.large (2 vCPU, 16GB RAM)
- Cross-region replica: Enabled (for DR)

**Connection Pooling:**
- PgBouncer: 2 instances (for connection pooling)
- Max Connections: 500
- Pool Mode: Transaction

**Security:**
- Encryption at rest: AES-256
- Encryption in transit: SSL/TLS required
- Network: Private subnet only
- Security Groups: Restricted to EKS cluster

### Redis (AWS ElastiCache)

**Cluster Specifications:**
- Node Type: cache.r6g.large (2 vCPU, 13GB RAM)
- Replication: 2 replicas
- Cluster Mode: Enabled (3 shards)
- Total Memory: 39GB
- Automatic Failover: Enabled
- Multi-AZ: Enabled

**Use Cases:**
- Session storage
- Rate limiting
- Cache layer
- Real-time data (leaderboards, counters)
- Pub/Sub for WebSocket

### RabbitMQ (Amazon MQ)

**Broker Specifications:**
- Instance Type: mq.m5.large
- Deployment Mode: Active/Standby (Multi-AZ)
- Storage: 100GB

**Queues:**
- `face-recognition-queue`: Face verification jobs
- `notification-queue`: Email, SMS, push notifications
- `report-generation-queue`: Report processing
- `analytics-queue`: Analytics data processing
- `audit-queue`: Audit log processing

## Object Storage (AWS S3)

**Buckets:**

1. **attendance-platform-faces** (Face embeddings & photos)
   - Versioning: Enabled
   - Encryption: AES-256
   - Lifecycle: Transition to Glacier after 90 days
   - Access: Private, presigned URLs only

2. **attendance-platform-reports** (Generated reports)
   - Versioning: Disabled
   - Encryption: AES-256
   - Lifecycle: Delete after 365 days
   - Access: Private, presigned URLs only

3. **attendance-platform-assets** (Static assets)
   - Versioning: Enabled
   - Encryption: AES-256
   - CloudFront Distribution: Enabled
   - Access: Public read

4. **attendance-platform-backups** (Database & file backups)
   - Versioning: Enabled
   - Encryption: AES-256
   - Lifecycle: Transition to Glacier Deep Archive after 30 days
   - Cross-region replication: Enabled
   - Access: Private

## CI/CD Pipeline

### GitHub Actions Workflow

```yaml
name: Deploy to Production

on:
  push:
    branches:
      - main
    tags:
      - 'v*'

env:
  AWS_REGION: us-east-1
  ECR_REGISTRY: 123456789.dkr.ecr.us-east-1.amazonaws.com
  EKS_CLUSTER: attendance-platform-prod

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Run tests
        run: npm test
        
      - name: Run linting
        run: npm run lint
        
      - name: Type checking
        run: npm run typecheck

  build-and-push:
    needs: test
    runs-on: ubuntu-latest
    strategy:
      matrix:
        service: [web-app, api-service, face-service]
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}
      
      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v1
      
      - name: Build and push Docker image
        env:
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -t $ECR_REGISTRY/${{ matrix.service }}:$IMAGE_TAG \
            -f apps/${{ matrix.service }}/Dockerfile .
          docker push $ECR_REGISTRY/${{ matrix.service }}:$IMAGE_TAG
          docker tag $ECR_REGISTRY/${{ matrix.service }}:$IMAGE_TAG \
            $ECR_REGISTRY/${{ matrix.service }}:latest
          docker push $ECR_REGISTRY/${{ matrix.service }}:latest

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v2
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: ${{ env.AWS_REGION }}
      
      - name: Update kubeconfig
        run: |
          aws eks update-kubeconfig --name $EKS_CLUSTER --region $AWS_REGION
      
      - name: Deploy to Kubernetes
        env:
          IMAGE_TAG: ${{ github.sha }}
        run: |
          kubectl set image deployment/web-app \
            web-app=$ECR_REGISTRY/web-app:$IMAGE_TAG \
            -n production
          kubectl set image deployment/api-service \
            api-service=$ECR_REGISTRY/api-service:$IMAGE_TAG \
            -n production
          kubectl set image deployment/face-service \
            face-service=$ECR_REGISTRY/face-service:$IMAGE_TAG \
            -n production
      
      - name: Wait for rollout
        run: |
          kubectl rollout status deployment/web-app -n production
          kubectl rollout status deployment/api-service -n production
          kubectl rollout status deployment/face-service -n production
      
      - name: Run smoke tests
        run: |
          ./scripts/smoke-tests.sh
      
      - name: Notify deployment
        if: always()
        uses: 8398a7/action-slack@v3
        with:
          status: ${{ job.status }}
          webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

## Monitoring & Observability

### Prometheus + Grafana

**Metrics Collected:**
- Pod CPU/Memory usage
- Request rate, latency, error rate (RED metrics)
- Database connection pool metrics
- Queue depth and processing time
- Face recognition accuracy and latency
- Custom business metrics (daily active users, attendance marks per day)

**Grafana Dashboards:**
- Infrastructure Overview
- Application Performance
- Database Metrics
- Face Service Performance
- Business Metrics

### Logging (ELK Stack)

**Components:**
- Elasticsearch: Log storage and indexing
- Logstash: Log processing pipeline
- Kibana: Visualization and search
- Filebeat: Log shipping from pods

**Log Retention:**
- Hot tier (SSD): 7 days
- Warm tier (HDD): 30 days
- Cold tier (S3): 90 days
- Archived: 1 year

### Distributed Tracing (Jaeger)

- Trace all API requests
- Track face recognition pipeline
- Monitor database queries
- Identify performance bottlenecks

### Alerting

**Alert Channels:**
- PagerDuty (critical alerts)
- Slack (warning alerts)
- Email (informational)

**Alert Rules:**
- Pod restart rate > 5 in 5 minutes
- API error rate > 5%
- API latency p95 > 1000ms
- Database CPU > 80%
- Redis memory > 90%
- Face service error rate > 2%
- Attendance marking failures > 1%
- Disk usage > 85%

## Disaster Recovery

### Backup Strategy

**Database Backups:**
- Automated daily snapshots (RDS)
- Point-in-time recovery (30-day window)
- Cross-region snapshot copies
- Monthly backup to Glacier

**Application Backups:**
- Docker images stored in ECR
- Kubernetes configurations in Git
- Secrets backed up to AWS Secrets Manager

**Object Storage:**
- S3 versioning enabled
- Cross-region replication
- Lifecycle policies for cost optimization

### Recovery Procedures

**RPO (Recovery Point Objective):** 1 hour
**RTO (Recovery Time Objective):** 2 hours

**Disaster Scenarios:**

1. **Single Pod Failure**: Automatic restart by Kubernetes
2. **Node Failure**: Pods rescheduled to healthy nodes
3. **AZ Failure**: Traffic routed to healthy AZ
4. **Region Failure**: Failover to DR region (manual)
5. **Database Failure**: Automatic failover to standby (Multi-AZ)
6. **Data Corruption**: Restore from backup

## Cost Optimization

### Resource Optimization
- Use spot instances for non-critical workloads
- Right-size instances based on actual usage
- Implement pod autoscaling
- Use Reserved Instances for baseline capacity

### Storage Optimization
- Implement lifecycle policies for S3
- Compress logs before archiving
- Use appropriate storage tiers

### Network Optimization
- Use CloudFront CDN for static assets
- Enable compression on ALB
- Implement caching strategies

**Estimated Monthly Cost (10,000 users):**
- EKS Cluster: $500
- EC2 Instances: $2,000
- RDS PostgreSQL: $800
- ElastiCache Redis: $300
- Amazon MQ: $200
- S3 Storage: $150
- CloudFront: $100
- Load Balancers: $50
- Data Transfer: $200
- **Total**: ~$4,300/month

## Security

See [security.md](./security.md) for detailed security architecture.

**Key Security Measures:**
- Network isolation (VPC, security groups)
- Secrets management (AWS Secrets Manager)
- Encryption at rest and in transit
- IAM roles and policies
- Container image scanning
- Runtime security monitoring
- DDoS protection (AWS Shield)
- WAF rules

## Scaling Strategy

See [scaling.md](./scaling.md) for detailed scaling architecture.

**Horizontal Pod Autoscaling:**
- CPU-based scaling (default threshold: 70%)
- Memory-based scaling (default threshold: 80%)
- Custom metrics scaling (queue depth, request rate)

**Cluster Autoscaling:**
- Automatic node provisioning
- Scale down during low traffic
- Separate node pools for different workloads

**Database Scaling:**
- Read replicas for read-heavy workloads
- Connection pooling
- Query optimization
- Partitioning for large tables
