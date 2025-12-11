# System Architecture Diagrams

This directory contains visual representations of the Multi-Role Attendance Platform architecture.

## High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                                                             │
│                              Internet / Users                               │
│                                                                             │
└─────────────────────────┬───────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         CloudFront CDN + AWS WAF                            │
│                    (DDoS Protection, Static Assets)                         │
└─────────────────────────┬───────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       Application Load Balancer (ALB)                       │
│                    (SSL Termination, Path-based Routing)                    │
└─────────────────────────┬───────────────────────────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
        ▼                 ▼                 ▼
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│  Next.js    │   │   NestJS    │   │Face Service │
│  Web App    │   │   API       │   │  (Python)   │
│             │   │  Gateway    │   │             │
│  - SSR      │   │  - Auth     │   │  - Face     │
│  - Client   │   │  - Business │   │    Detection│
│    Routing  │   │    Logic    │   │  - Face     │
│  - UI       │   │  - GraphQL  │   │    Encoding │
│             │   │  - REST     │   │  - Liveness │
│  Replicas:  │   │             │   │  - GPU      │
│  3-20 pods  │   │  Replicas:  │   │             │
│             │   │  5-50 pods  │   │  Replicas:  │
└─────────────┘   └──────┬──────┘   │  2-10 pods  │
                         │          └──────┬──────┘
                         │                 │
        ┌────────────────┼─────────────────┼────────────┐
        │                │                 │            │
        ▼                ▼                 ▼            ▼
┌─────────────┐   ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│ PostgreSQL  │   │    Redis    │   │  RabbitMQ   │   │  S3 Bucket  │
│             │   │             │   │             │   │             │
│ - Primary   │   │ - Session   │   │ - Face      │   │ - Images    │
│ - Replicas  │   │   Store     │   │   Jobs      │   │ - Reports   │
│   (2)       │   │ - Cache     │   │ - Notifs    │   │ - Backups   │
│ - Multi-AZ  │   │ - Rate      │   │ - Reports   │   │             │
│             │   │   Limiting  │   │             │   │             │
│ - Backups   │   │ - Pub/Sub   │   │ - Async     │   │             │
│             │   │             │   │   Processing│   │             │
│             │   │ Cluster:    │   │             │   │             │
│             │   │ 3 shards    │   │ Cluster:    │   │             │
│             │   │ 39GB total  │   │ 3 nodes     │   │             │
└─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘
```

## Data Flow: Face Recognition Attendance

```
┌──────────┐
│ Employee │ Opens attendance page
└────┬─────┘
     │
     ▼
┌─────────────────┐
│   Web Browser   │ 1. Request camera access
│  (Camera API)   │ 2. Capture selfie
└────┬────────────┘
     │
     ▼
┌─────────────────┐
│ Client-side     │ 3. Run passive liveness check
│ Liveness Model  │    Score: 0.96 ✓
│ (TensorFlow.js) │
└────┬────────────┘
     │
     ▼
┌─────────────────┐
│  Web Browser    │ 4. Get geolocation
│ (Geolocation)   │    Lat/Lon: 37.7749, -122.4194
└────┬────────────┘
     │
     │ 5. POST /api/attendance/check-in
     │    { image, location, livenessScore }
     ▼
┌─────────────────┐
│   NestJS API    │ 6. Validate JWT token
└────┬────────────┘ 7. Verify work schedule
     │
     ▼
┌─────────────────┐
│   PostgreSQL    │ 8. Fetch user's work schedule
└────┬────────────┘ 9. Create preliminary attendance record
     │              (status: processing)
     │
     ▼
┌─────────────────┐
│   S3 Bucket     │ 10. Upload attendance photo
└────┬────────────┘
     │
     ▼
┌─────────────────┐
│   RabbitMQ      │ 11. Publish face verification job
└────┬────────────┘     { userId, imageUrl, attendanceId }
     │
     │ 12. Face Worker consumes message
     ▼
┌─────────────────┐
│  Face Service   │ 13. Download image from S3
│   (Python)      │ 14. Extract face encoding
└────┬────────────┘
     │
     ▼
┌─────────────────┐
│   PostgreSQL    │ 15. Fetch enrolled face embeddings
│   (pgvector)    │     SELECT face_embedding FROM user_faces
└────┬────────────┘     WHERE user_id = ?
     │
     │ 16. Face embeddings retrieved
     ▼
┌─────────────────┐
│  Face Service   │ 17. Compare encodings (cosine similarity)
└────┬────────────┘     Similarity: 0.91 ✓ (threshold: 0.6)
     │
     │ 18. Face verified!
     ▼
┌─────────────────┐
│   NestJS API    │ 19. Update attendance record
└────┬────────────┘     - status: present/late
     │                  - face_match_score: 0.91
     │                  - liveness_score: 0.96
     │
     ▼
┌─────────────────┐
│   PostgreSQL    │ 20. Attendance saved
└────┬────────────┘ 21. Calculate status (on-time vs late)
     │
     │ 22. Publish events
     ▼
┌─────────────────┐
│   RabbitMQ      │ 23. Multiple queues
└────┬────────────┘     - notification-queue
     │                  - analytics-queue
     │                  - audit-queue
     │
     ├──────────────────┬──────────────────┬──────────────────┐
     ▼                  ▼                  ▼                  ▼
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│Notif     │    │Analytics │    │ Audit    │    │WebSocket │
│Worker    │    │Worker    │    │Worker    │    │Server    │
└────┬─────┘    └────┬─────┘    └────┬─────┘    └────┬─────┘
     │               │               │               │
     │ Send email    │ Update Redis  │ Write log     │ Push event
     │ Send SMS      │ counters      │ to DB         │ to client
     │ Send push     │               │               │
     ▼               ▼               ▼               ▼
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│SendGrid  │    │  Redis   │    │PostgreSQL│    │  Browser │
│Twilio    │    │          │    │          │    │          │
│  FCM     │    │          │    │          │    │          │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
                                                      │
                                                      ▼
                                                ┌──────────┐
                                                │Dashboard │
                                                │ Updated! │
                                                └──────────┘
```

## Network Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           VPC (10.0.0.0/16)                         │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │              Public Subnets (DMZ)                            │  │
│  │                                                               │  │
│  │  ┌──────────────────┐         ┌──────────────────┐          │  │
│  │  │ Load Balancer A  │         │ Load Balancer B  │          │  │
│  │  │  (10.0.1.0/24)   │         │  (10.0.2.0/24)   │          │  │
│  │  │  AZ-1            │         │  AZ-2            │          │  │
│  │  └──────────────────┘         └──────────────────┘          │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │              Private Subnets (Application)                   │  │
│  │                                                               │  │
│  │  ┌──────────────────┐         ┌──────────────────┐          │  │
│  │  │  EKS Nodes A     │         │  EKS Nodes B     │          │  │
│  │  │  (10.0.10.0/24)  │         │  (10.0.11.0/24)  │          │  │
│  │  │  AZ-1            │         │  AZ-2            │          │  │
│  │  │                  │         │                  │          │  │
│  │  │  - Web Pods      │         │  - Web Pods      │          │  │
│  │  │  - API Pods      │         │  - API Pods      │          │  │
│  │  │  - Face Pods     │         │  - Face Pods     │          │  │
│  │  └──────────────────┘         └──────────────────┘          │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │              Private Subnets (Data)                          │  │
│  │                                                               │  │
│  │  ┌──────────────────┐         ┌──────────────────┐          │  │
│  │  │  RDS Primary     │         │  RDS Replica     │          │  │
│  │  │  (10.0.20.0/24)  │────────▶│  (10.0.21.0/24)  │          │  │
│  │  │  AZ-1            │         │  AZ-2            │          │  │
│  │  └──────────────────┘         └──────────────────┘          │  │
│  │                                                               │  │
│  │  ┌──────────────────┐         ┌──────────────────┐          │  │
│  │  │  Redis Cluster   │         │  RabbitMQ        │          │  │
│  │  │  (ElastiCache)   │         │  (Amazon MQ)     │          │  │
│  │  └──────────────────┘         └──────────────────┘          │  │
│  └─────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘

External Services:
┌─────────────┐   ┌─────────────┐   ┌─────────────┐
│  S3 Bucket  │   │  CloudFront │   │  Route 53   │
│             │   │     CDN     │   │     DNS     │
└─────────────┘   └─────────────┘   └─────────────┘
```

## Security Layers

```
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 7: Application Security                │
│  - Input Validation                                             │
│  - SQL Injection Prevention                                     │
│  - XSS Protection                                               │
│  - CSRF Protection                                              │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 6: Authentication                      │
│  - JWT Tokens (RS256)                                           │
│  - MFA (TOTP)                                                   │
│  - Session Management                                           │
│  - Password Hashing (Argon2id)                                  │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 5: Authorization                       │
│  - RBAC (Role-Based Access Control)                             │
│  - Permission Scoping                                           │
│  - Row-Level Security (RLS)                                     │
│  - API Key Management                                           │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 4: Data Encryption                     │
│  - At Rest: AES-256                                             │
│  - In Transit: TLS 1.3                                          │
│  - Database: Transparent Data Encryption                        │
│  - Application-Level: Field Encryption                          │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 3: Network Security                    │
│  - VPC Isolation                                                │
│  - Security Groups                                              │
│  - Network ACLs                                                 │
│  - Private Subnets                                              │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 2: Infrastructure                      │
│  - DDoS Protection (AWS Shield)                                 │
│  - WAF Rules                                                    │
│  - Rate Limiting                                                │
│  - IP Whitelisting                                              │
└─────────────────────────────────────────────────────────────────┘
                              ▲
                              │
┌─────────────────────────────────────────────────────────────────┐
│                    Layer 1: Physical Security                   │
│  - AWS Data Centers                                             │
│  - ISO 27001 Certified                                          │
│  - SOC 2 Compliant                                              │
│  - Physical Access Controls                                     │
└─────────────────────────────────────────────────────────────────┘
```

## Deployment Pipeline

```
┌──────────────┐
│  Developer   │ git push
└──────┬───────┘
       │
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    GitHub Repository                          │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Webhook triggers
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    GitHub Actions                             │
│                                                               │
│  1. Checkout code                                             │
│  2. Install dependencies                                      │
│  3. Run linters (ESLint, Prettier)                            │
│  4. Type checking (TypeScript)                                │
│  5. Run unit tests                                            │
│  6. Run integration tests                                     │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Tests passed ✓
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    Build Docker Images                        │
│                                                               │
│  - attendance-platform/web-app:sha123                         │
│  - attendance-platform/api-service:sha123                     │
│  - attendance-platform/face-service:sha123                    │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Push to registry
       ▼
┌──────────────────────────────────────────────────────────────┐
│               Amazon ECR (Container Registry)                 │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Trigger deployment
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    Deploy to Kubernetes                       │
│                                                               │
│  1. Update deployment manifests                               │
│  2. Rolling update (zero downtime)                            │
│  3. Health checks                                             │
│  4. Wait for rollout completion                               │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ Deployment successful ✓
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    Post-Deployment                            │
│                                                               │
│  1. Run smoke tests                                           │
│  2. Verify health endpoints                                   │
│  3. Monitor error rates                                       │
│  4. Send notification (Slack)                                 │
└──────┬───────────────────────────────────────────────────────┘
       │
       │ All checks passed ✓
       ▼
┌──────────────────────────────────────────────────────────────┐
│                    Production Live!                           │
└──────────────────────────────────────────────────────────────┘
```

## Entity Relationship Diagram (Simplified)

```
┌─────────────┐
│organizations│
└──────┬──────┘
       │ 1:N
       ├────────────────────────────┐
       │                            │
       ▼                            ▼
┌─────────────┐            ┌─────────────┐
│ departments │            │    users    │
└──────┬──────┘            └──────┬──────┘
       │                          │
       │ 1:N                      │ 1:N
       └────────────┬─────────────┤
                    ▼             ▼
              ┌─────────────────────┐
              │ attendance_records  │
              └─────────────────────┘
                        │
                        │ 1:N
                        ▼
              ┌─────────────────────┐
              │ attendance_photos   │
              └─────────────────────┘

┌─────────────┐
│    users    │
└──────┬──────┘
       │ 1:N
       ├────────────────────────────┐
       │                            │
       ▼                            ▼
┌─────────────┐            ┌─────────────┐
│ user_faces  │            │leave_requests│
└─────────────┘            └─────────────┘

┌─────────────┐
│    roles    │
└──────┬──────┘
       │ M:N
       ▼
┌─────────────┐
│ user_roles  │◄────┐
└─────────────┘     │ M:N
                    │
              ┌─────────────┐
              │    users    │
              └─────────────┘
```
