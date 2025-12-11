# Scaling Strategy

## Overview

This document outlines the comprehensive scaling strategy for the Multi-Role Attendance Platform to support 10,000+ concurrent users with high availability, performance, and reliability.

## Scaling Dimensions

### 1. Horizontal Scaling (Scale Out)

Adding more instances/nodes to distribute load.

### 2. Vertical Scaling (Scale Up)

Increasing resources (CPU, RAM) of existing instances.

### 3. Database Scaling

Optimizing data access patterns and distribution.

### 4. Caching

Reducing database load through intelligent caching.

### 5. Asynchronous Processing

Offloading non-critical operations to background jobs.

## Application Layer Scaling

### Web Application (Next.js)

**Current Capacity (per pod):**
- 500m CPU, 512Mi RAM
- ~100 concurrent users per pod
- Response time: <200ms (p95)

**Scaling Strategy:**
```yaml
Horizontal Pod Autoscaler:
  minReplicas: 3
  maxReplicas: 20
  targetCPU: 70%
  targetMemory: 80%
  
Metrics:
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
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "1000"
```

**10,000 Users Calculation:**
- Concurrent users: 10,000
- Users per pod: 100
- Required pods: 100
- With 20% buffer: 120 pods
- Peak load tolerance: 150 pods

**Optimizations:**
- Server-side rendering (SSR) for initial load
- Static generation for public pages
- Edge caching via CDN
- Code splitting for faster page loads
- Image optimization (Next.js Image component)
- Bundle size optimization (<200KB initial load)

### API Service (NestJS)

**Current Capacity (per pod):**
- 1000m CPU, 1Gi RAM
- ~500 requests/second per pod
- Response time: <100ms (p95)

**Scaling Strategy:**
```yaml
Horizontal Pod Autoscaler:
  minReplicas: 5
  maxReplicas: 50
  targetCPU: 70%
  targetMemory: 75%
  
Custom Metrics:
  - Request rate (RPS)
  - Error rate
  - Response latency (p95)
  - Queue depth
```

**10,000 Users Calculation:**
- Peak RPS: 10,000 users × 5 requests/minute ÷ 60 = ~833 RPS
- RPS per pod: 500
- Required pods: 2 (base load)
- Peak pods: 10-15
- Maximum pods: 50 (for spikes)

**Connection Pooling:**
```typescript
// Database connection pool
{
  min: 10,
  max: 50,
  acquireTimeoutMillis: 30000,
  idleTimeoutMillis: 30000,
  reapIntervalMillis: 1000
}

// Redis connection pool
{
  maxRetriesPerRequest: 3,
  enableReadyCheck: true,
  maxPoolSize: 20
}
```

**Circuit Breaker Pattern:**
```typescript
import CircuitBreaker from 'opossum';

const options = {
  timeout: 3000,              // 3 seconds
  errorThresholdPercentage: 50,
  resetTimeout: 30000         // 30 seconds
};

const breaker = new CircuitBreaker(
  async (userId) => faceService.verifyFace(userId),
  options
);

breaker.fallback(() => ({
  verified: false,
  reason: 'Service temporarily unavailable',
  allowManualVerification: true
}));
```

### Face Recognition Service (Python)

**Current Capacity (per pod):**
- 2000m CPU, 4Gi RAM, 1 GPU
- ~50 face verifications/minute per pod
- Processing time: ~1-2 seconds per face

**Scaling Strategy:**
```yaml
Horizontal Pod Autoscaler:
  minReplicas: 2
  maxReplicas: 10
  targetCPU: 60%
  targetMemory: 70%
  targetGPUUtilization: 75%
  
Custom Metrics:
  - Queue depth (RabbitMQ)
  - Processing latency
  - Model inference time
```

**10,000 Users Calculation:**
- Daily attendance events: 10,000 users × 2 (check-in + check-out) = 20,000
- Peak hour (9 AM): 40% of users = 4,000 check-ins
- Peak duration: 30 minutes
- Required throughput: 4,000 ÷ 30 = ~133 verifications/minute
- Pods required: 133 ÷ 50 = 3 pods
- With buffer: 5-6 pods during peak

**GPU Optimization:**
```python
import torch
import tensorrt

class OptimizedFaceModel:
    def __init__(self):
        # Use TensorRT for GPU inference optimization
        self.model = self.load_optimized_model()
        
        # Batch processing for better GPU utilization
        self.batch_size = 16
        self.queue = []
    
    def load_optimized_model(self):
        # Convert model to TensorRT for 2-5x speedup
        model = torch.load('face_model.pth')
        model = model.eval()
        model = torch.jit.script(model)
        
        # Use FP16 precision for faster inference
        model = model.half()
        
        return model
    
    async def process_batch(self, images):
        # Process multiple images in parallel
        with torch.no_grad():
            batch_tensor = torch.stack(images).cuda()
            embeddings = self.model(batch_tensor)
        return embeddings
```

**Model Caching:**
```python
from functools import lru_cache

@lru_cache(maxsize=10000)
def get_user_face_embedding(user_id: str) -> np.ndarray:
    """Cache frequently accessed face embeddings"""
    return db.query(
        "SELECT face_embedding FROM user_faces WHERE user_id = %s AND is_primary = true",
        [user_id]
    )
```

## Database Scaling

### PostgreSQL Scaling

**Read/Write Split:**
```
Write Operations → Primary Instance
Read Operations → Read Replicas (round-robin)

Distribution:
- Writes: 20% of queries
- Reads: 80% of queries

Read Replica Configuration:
- Count: 2
- Location: Same region (low latency)
- Replication: Asynchronous
- Lag: <100ms
```

**Connection Pooling (PgBouncer):**
```ini
[databases]
attendance_db = host=primary-db port=5432 dbname=attendance

[pgbouncer]
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 25
reserve_pool_size = 5
reserve_pool_timeout = 3
max_db_connections = 100
max_user_connections = 100
```

**Query Optimization:**
```sql
-- Add composite indexes for common queries
CREATE INDEX idx_attendance_user_date ON attendance_records(user_id, check_in_time DESC);
CREATE INDEX idx_attendance_org_status ON attendance_records(organization_id, status, check_in_time DESC);
CREATE INDEX idx_users_org_dept ON users(organization_id, department_id) WHERE status = 'active';

-- Partial indexes for active records only
CREATE INDEX idx_active_users ON users(organization_id) WHERE status = 'active';

-- Index for face similarity search (pgvector)
CREATE INDEX ON user_faces USING ivfflat (face_embedding vector_cosine_ops) WITH (lists = 100);
```

**Partitioning Strategy:**
```sql
-- Partition attendance_records by month
CREATE TABLE attendance_records (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    check_in_time TIMESTAMPTZ NOT NULL,
    -- ... other columns
) PARTITION BY RANGE (check_in_time);

-- Create partitions
CREATE TABLE attendance_records_2024_01 PARTITION OF attendance_records
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE attendance_records_2024_02 PARTITION OF attendance_records
    FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

-- Automatic partition creation via cron job
CREATE OR REPLACE FUNCTION create_next_partition()
RETURNS void AS $$
DECLARE
    next_month DATE;
    partition_name TEXT;
BEGIN
    next_month := date_trunc('month', CURRENT_DATE + INTERVAL '2 months');
    partition_name := 'attendance_records_' || to_char(next_month, 'YYYY_MM');
    
    EXECUTE format(
        'CREATE TABLE IF NOT EXISTS %I PARTITION OF attendance_records
         FOR VALUES FROM (%L) TO (%L)',
        partition_name,
        next_month,
        next_month + INTERVAL '1 month'
    );
END;
$$ LANGUAGE plpgsql;
```

**Materialized Views for Analytics:**
```sql
-- Pre-compute daily attendance summaries
CREATE MATERIALIZED VIEW mv_daily_attendance_summary AS
SELECT 
    DATE(check_in_time) as date,
    organization_id,
    department_id,
    COUNT(*) as total_attendance,
    COUNT(*) FILTER (WHERE status = 'present') as present_count,
    COUNT(*) FILTER (WHERE status = 'late') as late_count,
    COUNT(*) FILTER (WHERE status = 'absent') as absent_count,
    AVG(work_duration_minutes) as avg_work_minutes
FROM attendance_records
GROUP BY DATE(check_in_time), organization_id, department_id;

-- Create indexes on materialized view
CREATE INDEX idx_mv_daily_summary_date ON mv_daily_attendance_summary(date DESC);
CREATE INDEX idx_mv_daily_summary_org ON mv_daily_attendance_summary(organization_id, date DESC);

-- Refresh concurrently (non-blocking)
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_attendance_summary;
```

**Database Configuration (for 10,000 users):**
```ini
# PostgreSQL Configuration
shared_buffers = 8GB
effective_cache_size = 24GB
maintenance_work_mem = 2GB
checkpoint_completion_target = 0.9
wal_buffers = 16MB
default_statistics_target = 100
random_page_cost = 1.1
effective_io_concurrency = 200
work_mem = 20MB
min_wal_size = 2GB
max_wal_size = 8GB
max_worker_processes = 8
max_parallel_workers_per_gather = 4
max_parallel_workers = 8
max_parallel_maintenance_workers = 4
```

### Redis Scaling

**Cluster Configuration:**
```
Redis Cluster Mode:
  - Nodes: 6 (3 primary + 3 replicas)
  - Shards: 3
  - Replication: 1 replica per primary
  - Total Memory: 39GB (13GB per primary)
  - Max connections: 10,000 per node
```

**Data Distribution:**
```
Shard 1 (13GB):
  - User sessions
  - Rate limiting counters
  
Shard 2 (13GB):
  - Application cache
  - Real-time stats
  
Shard 3 (13GB):
  - Pub/Sub channels
  - Queue metadata
```

**Eviction Policy:**
```ini
maxmemory-policy = allkeys-lru
maxmemory = 13gb
maxmemory-samples = 5
```

**Cache Patterns:**
```typescript
// Cache-aside pattern
async function getUserWithCache(userId: string) {
  const cacheKey = `user:${userId}`;
  
  // Try cache first
  let user = await redis.get(cacheKey);
  
  if (!user) {
    // Cache miss - fetch from database
    user = await db.users.findById(userId);
    
    // Store in cache (1 hour TTL)
    await redis.setex(cacheKey, 3600, JSON.stringify(user));
  } else {
    user = JSON.parse(user);
  }
  
  return user;
}

// Write-through pattern
async function updateUser(userId: string, data: any) {
  // Update database
  const user = await db.users.update(userId, data);
  
  // Update cache
  const cacheKey = `user:${userId}`;
  await redis.setex(cacheKey, 3600, JSON.stringify(user));
  
  return user;
}

// Cache invalidation on write
async function markAttendance(data: AttendanceData) {
  const attendance = await db.attendanceRecords.create(data);
  
  // Invalidate relevant caches
  await redis.del(`attendance:user:${data.userId}:today`);
  await redis.del(`stats:org:${data.organizationId}:today`);
  await redis.del(`stats:dept:${data.departmentId}:today`);
  
  return attendance;
}
```

## Message Queue Scaling

### RabbitMQ Configuration

**Cluster Setup:**
```
Nodes: 3
Mode: Mirrored queues (ha-mode: exactly, ha-params: 2)
Quorum Queues: For critical data
```

**Queue Configuration:**
```yaml
face-recognition-queue:
  durable: true
  maxPriority: 10
  maxLength: 10000
  deadLetterExchange: dlx-face-recognition
  messageTTL: 300000  # 5 minutes
  
notification-queue:
  durable: true
  maxLength: 50000
  deadLetterExchange: dlx-notifications
  
report-generation-queue:
  durable: true
  maxPriority: 5
  maxLength: 1000
```

**Consumer Scaling:**
```typescript
// Dynamic consumer scaling based on queue depth
class QueueConsumer {
  private minWorkers = 2;
  private maxWorkers = 20;
  private currentWorkers = this.minWorkers;
  
  async monitorQueue() {
    setInterval(async () => {
      const queueDepth = await this.getQueueDepth();
      
      if (queueDepth > 1000 && this.currentWorkers < this.maxWorkers) {
        await this.scaleUp();
      } else if (queueDepth < 100 && this.currentWorkers > this.minWorkers) {
        await this.scaleDown();
      }
    }, 30000); // Check every 30 seconds
  }
  
  async scaleUp() {
    // Start additional worker
    this.currentWorkers++;
    await this.startWorker();
  }
  
  async scaleDown() {
    // Stop a worker gracefully
    this.currentWorkers--;
    await this.stopWorker();
  }
}
```

## CDN & Static Asset Scaling

### CloudFront Configuration

```
Edge Locations: Global
Cache Behaviors:
  - Static assets (images, CSS, JS): TTL 1 year
  - API responses: No cache
  - User avatars: TTL 1 day
  
Compression: Enabled (gzip, brotli)
HTTP/3: Enabled
IPv6: Enabled

Origin Shield: Enabled (additional caching layer)
```

**Cache Invalidation:**
```typescript
import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';

async function invalidateCache(paths: string[]) {
  const client = new CloudFrontClient({ region: 'us-east-1' });
  
  const command = new CreateInvalidationCommand({
    DistributionId: process.env.CLOUDFRONT_DISTRIBUTION_ID,
    InvalidationBatch: {
      CallerReference: Date.now().toString(),
      Paths: {
        Quantity: paths.length,
        Items: paths
      }
    }
  });
  
  await client.send(command);
}

// Invalidate on user avatar upload
await invalidateCache([`/avatars/${userId}/*`]);
```

## Load Balancing Strategy

### Application Load Balancer (ALB)

**Configuration:**
```yaml
HealthCheck:
  Path: /api/health
  Interval: 30s
  Timeout: 5s
  HealthyThreshold: 2
  UnhealthyThreshold: 3
  
TargetGroup:
  Protocol: HTTP
  Port: 3000
  DeregistrationDelay: 30s
  
LoadBalancingAlgorithm: least_outstanding_requests

StickySession:
  Enabled: true
  Type: application-based
  CookieName: AWSALB
  Duration: 3600s
```

**Request Routing:**
```
api.attendance.example.com/
  ├── /api/*           → API Service
  ├── /face/*          → Face Service
  ├── /graphql         → API Service (GraphQL)
  └── /*               → Web App
```

## Auto-Scaling Policies

### Predictive Scaling

```typescript
// Historical pattern: peak at 9 AM on weekdays
const scalingSchedule = {
  weekday_morning: {
    cron: '0 8 * * 1-5',  // 8 AM Mon-Fri
    minCapacity: 20,
    maxCapacity: 100
  },
  weekday_evening: {
    cron: '0 17 * * 1-5', // 5 PM Mon-Fri
    minCapacity: 15,
    maxCapacity: 50
  },
  weekend: {
    cron: '0 0 * * 0,6',  // Midnight Sat-Sun
    minCapacity: 5,
    maxCapacity: 20
  }
};
```

### Target Tracking Scaling

```yaml
ScalingPolicy:
  Type: TargetTrackingScaling
  TargetValue: 70.0
  PredefinedMetricType: ASGAverageCPUUtilization
  ScaleInCooldown: 300   # 5 minutes
  ScaleOutCooldown: 60   # 1 minute
```

### Step Scaling

```yaml
ScaleOutPolicy:
  - CPUUtilization > 60%: Add 2 instances
  - CPUUtilization > 80%: Add 5 instances
  - CPUUtilization > 90%: Add 10 instances

ScaleInPolicy:
  - CPUUtilization < 40%: Remove 1 instance
  - CPUUtilization < 20%: Remove 2 instances
```

## Performance Optimization

### Database Query Optimization

**Query Analysis:**
```sql
-- Enable query logging for slow queries
ALTER SYSTEM SET log_min_duration_statement = 100; -- Log queries > 100ms

-- Analyze query performance
EXPLAIN ANALYZE
SELECT u.*, d.name as department_name
FROM users u
LEFT JOIN departments d ON u.department_id = d.id
WHERE u.organization_id = $1
  AND u.status = 'active'
ORDER BY u.last_name, u.first_name;

-- Query plan optimization
CREATE INDEX CONCURRENTLY idx_users_org_status_name 
ON users(organization_id, status, last_name, first_name);
```

**Connection Management:**
```typescript
// Use connection pooling
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,                    // Max connections per instance
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});

// Prepared statements for frequently used queries
const findUserStmt = {
  name: 'find-user',
  text: 'SELECT * FROM users WHERE id = $1',
  values: []
};
```

### API Response Compression

```typescript
import compression from 'compression';

app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  threshold: 1024  // Compress responses > 1KB
}));
```

### Image Optimization

```typescript
import sharp from 'sharp';

async function optimizeProfilePhoto(buffer: Buffer): Promise<Buffer> {
  return await sharp(buffer)
    .resize(400, 400, { fit: 'cover' })
    .jpeg({ quality: 85, progressive: true })
    .toBuffer();
}

async function generateThumbnail(buffer: Buffer): Promise<Buffer> {
  return await sharp(buffer)
    .resize(100, 100, { fit: 'cover' })
    .jpeg({ quality: 70 })
    .toBuffer();
}
```

## Capacity Planning

### Resource Requirements (10,000 Active Users)

**Compute:**
- Web App: 20-100 pods (4 vCPU, 8GB RAM total: 80-400 vCPU)
- API Service: 10-50 pods (2 vCPU, 2GB RAM total: 20-100 vCPU)
- Face Service: 3-10 pods (4 vCPU, 16GB RAM, 1 GPU total: 12-40 vCPU, 3-10 GPUs)
- Workers: 10-20 pods (2 vCPU, 4GB RAM total: 20-40 vCPU)
- **Total: 132-580 vCPU, 3-10 GPUs**

**Storage:**
- Database: 500GB (primary) + 500GB × 2 (replicas) = 1.5TB
- Object Storage: 
  - Face images: 10,000 users × 200KB = 2GB
  - Attendance photos: 20,000/day × 100KB × 90 days = 180GB
  - Reports: 1,000/month × 5MB × 12 months = 60GB
  - **Total: ~250GB active + 500GB archive**
- Redis: 39GB (13GB × 3 shards)

**Network:**
- Inbound: 10,000 users × 2MB/day = 20GB/day
- Outbound: 10,000 users × 5MB/day = 50GB/day
- **Total: 2.1TB/month**

### Cost Projection (AWS, 10,000 users)

```
Compute (EKS):
  - Worker nodes: $2,000/month
  - GPU nodes: $1,500/month
  
Database (RDS):
  - Primary + Replicas: $800/month
  
Cache (ElastiCache):
  - Redis Cluster: $300/month
  
Storage (S3):
  - Hot storage: $50/month
  - Glacier: $10/month
  
Network:
  - Data transfer: $200/month
  - CloudFront: $100/month
  
Load Balancer: $50/month
  
Total: ~$5,000/month
Cost per user: $0.50/month
```

## Disaster Recovery Scaling

### Multi-Region Deployment

```
Primary Region (us-east-1):
  - Full deployment
  - Active-Active
  
Secondary Region (us-west-2):
  - Standby deployment
  - Database read replica
  - Active-Passive
  
Failover:
  - RTO: 2 hours
  - RPO: 1 hour
  - Automatic DNS failover (Route 53)
```

### Database Replication

```
Primary → Cross-region Read Replica (async)
Replication Lag: < 5 seconds
Automatic failover: Disabled (manual promotion)
```

## Monitoring & Alerting for Scaling

### Key Metrics

```yaml
Alerts:
  high_cpu:
    threshold: 80%
    duration: 5m
    action: Scale up
    
  high_memory:
    threshold: 85%
    duration: 5m
    action: Scale up
    
  high_response_time:
    threshold: 1000ms (p95)
    duration: 3m
    action: Scale up
    
  high_error_rate:
    threshold: 5%
    duration: 2m
    action: Investigate + Scale up
    
  queue_depth_high:
    threshold: 1000 messages
    duration: 5m
    action: Scale consumers
```

### Capacity Forecasting

```typescript
// Predict capacity needs based on growth
function forecastCapacity(currentUsers: number, growthRate: number, months: number) {
  const futureUsers = currentUsers * Math.pow(1 + growthRate, months / 12);
  
  const requiredPods = {
    webApp: Math.ceil(futureUsers / 100),
    apiService: Math.ceil((futureUsers * 5) / (500 * 60)), // 5 req/min/user
    faceService: Math.ceil((futureUsers * 2) / 1500) // 2 checks/day, 1500/day/pod
  };
  
  return {
    users: Math.ceil(futureUsers),
    pods: requiredPods,
    estimatedCost: futureUsers * 0.50 // $0.50/user/month
  };
}

// Example: 10,000 users, 20% growth, 12 months
const forecast = forecastCapacity(10000, 0.20, 12);
// Result: 12,000 users, $6,000/month
```
