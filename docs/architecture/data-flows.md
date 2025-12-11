# Data Flows & System Interactions

## Overview

This document describes the end-to-end data flows for key user journeys and system operations in the Multi-Role Attendance Platform.

## Core Data Flows

### 1. User Registration & Onboarding Flow

```
┌──────────┐
│  User    │
└────┬─────┘
     │ 1. Submit registration form
     ▼
┌─────────────────┐
│   Web App       │
│   (Next.js)     │
└────┬────────────┘
     │ 2. POST /api/auth/register
     ▼
┌─────────────────┐
│   API Gateway   │
│   (NestJS)      │
└────┬────────────┘
     │ 3. Validate input
     │ 4. Check email uniqueness
     ▼
┌─────────────────┐
│   PostgreSQL    │ ──┐
└────┬────────────┘   │ 5. Create user record
     │                │
     │ ◄──────────────┘
     │ 6. User created
     ▼
┌─────────────────┐
│   RabbitMQ      │
└────┬────────────┘
     │ 7. Queue welcome email
     ▼
┌─────────────────┐
│Email Worker     │
└────┬────────────┘
     │ 8. Send welcome email
     ▼
┌─────────────────┐
│   SendGrid      │
└────┬────────────┘
     │ 9. Email delivered
     ▼
┌─────────────────┐
│   Audit Log     │
└─────────────────┘
```

**Steps:**
1. User fills registration form (email, password, name, organization)
2. Web app sends POST request to API
3. API validates input (email format, password strength, organization exists)
4. Check if email already exists in database
5. Hash password with Argon2id
6. Create user record in PostgreSQL with status 'pending'
7. Insert audit log entry
8. Publish 'user.created' event to RabbitMQ
9. Email worker picks up event and sends welcome email
10. Return success response with user data (without password)
11. Redirect user to email verification page

**Data Transformations:**
- Password: Plaintext → Argon2id hash
- User data: Form input → Validated DTO → Database entity
- Event payload: User entity → Notification message

### 2. Face Enrollment Flow

```
┌──────────┐
│  User    │
└────┬─────┘
     │ 1. Capture photo from camera
     ▼
┌─────────────────┐
│   Web App       │
│  (Camera API)   │
└────┬────────────┘
     │ 2. Run liveness check (client-side)
     ▼
┌─────────────────┐
│  Liveness Model │
│ (TensorFlow.js) │
└────┬────────────┘
     │ 3. Liveness score: 0.95
     │
     │ 4. POST /api/users/:id/faces
     │    (multipart/form-data)
     ▼
┌─────────────────┐
│   API Gateway   │
│   (NestJS)      │
└────┬────────────┘
     │ 5. Validate file (type, size)
     │ 6. Upload to S3 (original)
     ▼
┌─────────────────┐
│   S3 Bucket     │
└────┬────────────┘
     │ 7. Image URL
     │
     │ 8. POST /face/enroll
     ▼
┌─────────────────┐
│  Face Service   │
│   (Python)      │
└────┬────────────┘
     │ 9. Detect faces
     │ 10. Extract face encoding (128D vector)
     │ 11. Calculate quality score
     ▼
┌─────────────────┐
│   API Gateway   │
└────┬────────────┘
     │ 12. Store face embedding
     ▼
┌─────────────────┐
│   PostgreSQL    │
│ (pgvector ext)  │
└────┬────────────┘
     │ 13. Face record created
     │
     │ 14. Delete original image
     │     (optional, keep thumbnail)
     ▼
┌─────────────────┐
│   Response      │
│ face_id: uuid   │
│ quality: 0.92   │
└─────────────────┘
```

**Steps:**
1. User captures photo using device camera
2. Client-side liveness detection (passive)
3. If liveness score > 0.85, allow upload
4. Upload image to API with liveness score
5. API validates file (max 10MB, JPEG/PNG only)
6. Upload original image to S3
7. Forward image to Face Service
8. Face Service detects faces (should be exactly 1)
9. Extract 128-dimensional face encoding using dlib/face_recognition
10. Calculate quality score based on:
    - Face size
    - Brightness
    - Sharpness
    - Pose (frontality)
11. If quality < 0.7, reject and ask for retake
12. Store face embedding in PostgreSQL with pgvector extension
13. Delete original high-res image (GDPR compliance)
14. Keep thumbnail for UI display
15. Return success response

**Data Transformations:**
- Image: JPEG/PNG → Base64 → S3 object
- Face: Image → Face encoding (128D float array) → VECTOR type in DB
- Quality metrics: Image properties → Score (0-1)

### 3. Attendance Marking Flow (Face Recognition)

```
┌──────────┐
│ Employee │
└────┬─────┘
     │ 1. Open attendance page
     ▼
┌─────────────────┐
│   Web App       │
└────┬────────────┘
     │ 2. Start camera stream
     │ 3. Capture selfie
     │ 4. Run liveness detection
     ▼
┌─────────────────┐
│  Liveness Check │
└────┬────────────┘
     │ 5. Liveness: 0.96 ✓
     │
     │ 6. Get geolocation
     ▼
┌─────────────────┐
│ Browser Geo API │
└────┬────────────┘
     │ 7. Lat/Lon coordinates
     │
     │ 8. POST /api/attendance/check-in
     │    { image, location, livenessScore }
     ▼
┌─────────────────┐
│   API Gateway   │
└────┬────────────┘
     │ 9. Verify user session
     │ 10. Check work schedule
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 11. User's work schedule
     │
     │ 12. Upload photo to S3
     ▼
┌─────────────────┐
│   S3 Bucket     │
└────┬────────────┘
     │ 13. Photo URL
     │
     │ 14. Publish face verification job
     ▼
┌─────────────────┐
│   RabbitMQ      │
│ (face-rec-queue)│
└────┬────────────┘
     │ 15. Face Worker picks up
     ▼
┌─────────────────┐
│  Face Service   │
└────┬────────────┘
     │ 16. Fetch user's enrolled faces
     ▼
┌─────────────────┐
│   PostgreSQL    │
│  (Face vectors) │
└────┬────────────┘
     │ 17. Enrolled face embeddings
     │
     │ 18. Extract face from submitted photo
     │ 19. Compare with enrolled faces
     │     (cosine similarity)
     │ 20. Match found: similarity = 0.91
     ▼
┌─────────────────┐
│   API Gateway   │
└────┬────────────┘
     │ 21. Create attendance record
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 22. Attendance record created
     │ 23. Calculate status (on-time/late)
     │
     │ 24. Publish events
     ▼
┌─────────────────┐
│   RabbitMQ      │
└────┬────────────┘
     │ 25a. Notification queue
     │ 25b. Analytics queue
     │ 25c. Audit queue
     ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│Notification Svc │    │ Analytics Svc   │    │  Audit Service  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
     │                      │                      │
     ▼                      ▼                      ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│Send notification│    │Update stats     │    │Log attendance   │
│to user          │    │(Redis counters) │    │event            │
└─────────────────┘    └─────────────────┘    └─────────────────┘
     │
     │ 26. WebSocket notification
     ▼
┌─────────────────┐
│   Web App       │
│(Real-time update)│
└─────────────────┘
```

**Steps:**
1-7. User captures selfie with liveness and location
8. Submit check-in request
9. API validates JWT token and extracts userId
10. Fetch user's work schedule from database
11. Upload attendance photo to S3
12. Create preliminary attendance record (status: processing)
13. Publish face verification job to RabbitMQ
14. Face worker picks up the job asynchronously
15. Fetch user's enrolled face embeddings
16. Extract face encoding from submitted photo
17. Compare encodings using cosine similarity
18. If similarity > 0.6 (threshold), face verified
19. Update attendance record:
    - Status: present/late (based on work schedule)
    - Face match score: 0.91
    - Liveness score: 0.96
20. Publish events for notifications, analytics, audit
21. Send real-time notification to user via WebSocket
22. Return success response

**Status Determination Logic:**
```typescript
function determineAttendanceStatus(
  checkInTime: Date,
  scheduledStartTime: Date,
  gracePeriodMinutes: number
): string {
  const diff = (checkInTime.getTime() - scheduledStartTime.getTime()) / 60000;
  
  if (diff <= gracePeriodMinutes) {
    return 'present';
  } else if (diff <= 120) { // 2 hours
    return 'late';
  } else {
    return 'absent'; // Too late, marked absent
  }
}
```

### 4. Leave Request & Approval Flow

```
┌──────────┐
│ Employee │
└────┬─────┘
     │ 1. Submit leave request
     │    (type, dates, reason)
     ▼
┌─────────────────┐
│   Web App       │
└────┬────────────┘
     │ 2. POST /api/leave-requests
     ▼
┌─────────────────┐
│   API Gateway   │
└────┬────────────┘
     │ 3. Validate dates
     │ 4. Check leave balance
     │ 5. Check overlapping requests
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 6. Create leave request (status: pending)
     │ 7. Deduct from pending balance
     │
     │ 8. Find approver (manager)
     ▼
┌─────────────────┐
│   RabbitMQ      │
└────┬────────────┘
     │ 9. Queue notification
     ▼
┌─────────────────┐
│Notification Svc │
└────┬────────────┘
     │ 10. Send email to manager
     │ 11. Send push notification
     │ 12. Send in-app notification
     ▼
┌──────────┐
│ Manager  │
└────┬─────┘
     │ 13. Review leave request
     │ 14. POST /api/leave-requests/:id/approve
     ▼
┌─────────────────┐
│   API Gateway   │
└────┬────────────┘
     │ 15. Update request status: approved
     │ 16. Move from pending to used balance
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 17. Publish events
     ▼
┌─────────────────┐
│   RabbitMQ      │
└────┬────────────┘
     │ 18a. Notify employee
     │ 18b. Update calendar
     │ 18c. Sync to HRMS
     ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│Notify Employee  │    │Update Calendar  │    │  Sync HRMS      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

**Leave Balance Calculation:**
```typescript
interface LeaveBalance {
  leaveTypeId: string;
  allocated: number;    // Yearly allocation
  used: number;        // Already used
  pending: number;     // In pending requests
  available: number;   // allocated - used - pending
}

async function checkLeaveBalance(
  userId: string,
  leaveTypeId: string,
  daysRequested: number
): Promise<boolean> {
  const balance = await getLeaveBalance(userId, leaveTypeId);
  return balance.available >= daysRequested;
}
```

### 5. Report Generation Flow

```
┌──────────┐
│  Manager │
└────┬─────┘
     │ 1. Request report
     │    (type: attendance_summary, params)
     ▼
┌─────────────────┐
│   Web App       │
└────┬────────────┘
     │ 2. POST /api/reports/generate
     ▼
┌─────────────────┐
│   API Gateway   │
└────┬────────────┘
     │ 3. Create report record (status: pending)
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 4. Report record created
     │
     │ 5. Publish report job
     ▼
┌─────────────────┐
│   RabbitMQ      │
│(report-queue)   │
└────┬────────────┘
     │ 6. Report Worker picks up
     ▼
┌─────────────────┐
│  Report Worker  │
└────┬────────────┘
     │ 7. Update status: processing
     │ 8. Query attendance data
     ▼
┌─────────────────┐
│   PostgreSQL    │
│(Materialized    │
│     Views)      │
└────┬────────────┘
     │ 9. Aggregated data
     │
     │ 10. Generate charts (if requested)
     ▼
┌─────────────────┐
│  Chart Library  │
│ (Chart.js/D3)   │
└────┬────────────┘
     │ 11. Chart images
     │
     │ 12. Generate document
     ▼
┌─────────────────┐
│PDF/Excel Service│
│  (Puppeteer/    │
│   ExcelJS)      │
└────┬────────────┘
     │ 13. Generated file
     │
     │ 14. Upload to S3
     ▼
┌─────────────────┐
│   S3 Bucket     │
└────┬────────────┘
     │ 15. File URL
     │
     │ 16. Update report record
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 17. Status: completed, file_url set
     │
     │ 18. Publish event
     ▼
┌─────────────────┐
│   RabbitMQ      │
└────┬────────────┘
     │ 19. Notify user
     ▼
┌─────────────────┐
│Notification Svc │
└────┬────────────┘
     │ 20. Send email with download link
     │ 21. Push notification
     │ 22. WebSocket update
     ▼
┌──────────┐
│  Manager │
└──────────┘
```

**Report Types & Queries:**

1. **Attendance Summary**:
```sql
SELECT 
  u.employee_id,
  u.first_name,
  u.last_name,
  COUNT(*) as days_present,
  COUNT(*) FILTER (WHERE a.status = 'late') as days_late,
  COUNT(*) FILTER (WHERE a.status = 'absent') as days_absent,
  SUM(a.work_duration_minutes) / 60.0 as total_hours,
  SUM(a.overtime_minutes) / 60.0 as overtime_hours
FROM users u
LEFT JOIN attendance_records a ON u.id = a.user_id
WHERE a.check_in_time BETWEEN $1 AND $2
  AND u.department_id = $3
GROUP BY u.id
ORDER BY u.last_name, u.first_name;
```

2. **Department Statistics**:
```sql
SELECT 
  d.name as department,
  COUNT(DISTINCT u.id) as total_employees,
  COUNT(DISTINCT CASE WHEN a.status = 'present' THEN u.id END) as present_today,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN a.status = 'present' THEN u.id END) / 
        NULLIF(COUNT(DISTINCT u.id), 0), 2) as attendance_rate
FROM departments d
LEFT JOIN users u ON d.id = u.department_id
LEFT JOIN attendance_records a ON u.id = a.user_id 
  AND DATE(a.check_in_time) = CURRENT_DATE
WHERE d.organization_id = $1
GROUP BY d.id;
```

### 6. Real-Time Dashboard Updates

```
┌──────────────────────────────────────────────────────────┐
│                    Dashboard Flow                         │
└──────────────────────────────────────────────────────────┘

1. User opens dashboard
   ↓
2. WebSocket connection established
   ↓
3. Subscribe to relevant channels
   - organization.{orgId}.attendance
   - user.{userId}.notifications
   ↓
4. Initial data load via REST API
   - Today's stats
   - Recent attendance
   - Pending approvals
   ↓
5. Real-time updates via WebSocket
   ↓
6. Event: attendance.marked
   ↓
7. Update dashboard counters
   - Present count +1
   - Attendance rate recalculated
   ↓
8. Event: leave.approved
   ↓
9. Update leave calendar
   ↓
10. Event: notification.received
    ↓
11. Show notification toast
```

**WebSocket Message Format:**
```typescript
interface WebSocketMessage {
  type: 'event' | 'subscription' | 'heartbeat';
  channel?: string;
  event?: string;
  data?: any;
  timestamp: string;
}

// Example: Attendance marked event
{
  type: 'event',
  channel: 'organization.{orgId}.attendance',
  event: 'attendance.marked',
  data: {
    userId: 'uuid',
    userName: 'John Doe',
    checkInTime: '2024-01-15T09:00:00Z',
    status: 'present',
    location: { latitude: 37.7749, longitude: -122.4194 }
  },
  timestamp: '2024-01-15T09:00:01Z'
}
```

### 7. Data Synchronization Flow (HRMS Integration)

```
┌─────────────────┐
│  Scheduled Job  │
│  (Cron: Daily   │
│   at 2 AM UTC)  │
└────┬────────────┘
     │ 1. Trigger sync job
     ▼
┌─────────────────┐
│  Sync Worker    │
└────┬────────────┘
     │ 2. Fetch employees from HRMS
     ▼
┌─────────────────┐
│   HRMS API      │
└────┬────────────┘
     │ 3. Employee data (JSON)
     │
     │ 4. Compare with local database
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 5. Identify changes
     │    - New employees
     │    - Updated employees
     │    - Terminated employees
     │
     │ 6. Create/Update/Deactivate users
     │
     │ 7. Push attendance data to HRMS
     ▼
┌─────────────────┐
│   HRMS API      │
└────┬────────────┘
     │ 8. Attendance records uploaded
     │
     │ 9. Log sync results
     ▼
┌─────────────────┐
│   Audit Log     │
└─────────────────┘
```

**Sync Logic:**
```typescript
async function syncEmployees() {
  // Fetch from HRMS
  const hrmsEmployees = await hrmsApi.getEmployees();
  
  // Fetch from local DB
  const localEmployees = await db.users.findAll();
  
  // Create maps for comparison
  const hrmsMap = new Map(hrmsEmployees.map(e => [e.employeeId, e]));
  const localMap = new Map(localEmployees.map(e => [e.employeeId, e]));
  
  const toCreate = [];
  const toUpdate = [];
  const toDeactivate = [];
  
  // Find new and updated employees
  for (const [empId, hrmsEmp] of hrmsMap) {
    if (!localMap.has(empId)) {
      toCreate.push(hrmsEmp);
    } else {
      const localEmp = localMap.get(empId);
      if (hasChanges(hrmsEmp, localEmp)) {
        toUpdate.push({ hrmsEmp, localEmp });
      }
    }
  }
  
  // Find terminated employees
  for (const [empId, localEmp] of localMap) {
    if (!hrmsMap.has(empId) && localEmp.status === 'active') {
      toDeactivate.push(localEmp);
    }
  }
  
  // Apply changes
  await Promise.all([
    ...toCreate.map(e => createUser(e)),
    ...toUpdate.map(u => updateUser(u.localEmp.id, u.hrmsEmp)),
    ...toDeactivate.map(e => deactivateUser(e.id))
  ]);
  
  // Log results
  await logSyncResults({
    created: toCreate.length,
    updated: toUpdate.length,
    deactivated: toDeactivate.length,
    timestamp: new Date()
  });
}
```

## Data Retention & Archival Flow

```
┌─────────────────┐
│  Scheduled Job  │
│ (Cron: Monthly) │
└────┬────────────┘
     │ 1. Identify old records
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 2. Records older than retention period
     │    - Attendance: 7 years
     │    - Audit logs: 5 years
     │    - Notifications: 90 days
     │
     │ 3. Export to archive format
     ▼
┌─────────────────┐
│ Archive Service │
└────┬────────────┘
     │ 4. Compress data (gzip)
     │ 5. Encrypt archive
     │
     │ 6. Upload to Glacier
     ▼
┌─────────────────┐
│  S3 Glacier     │
└────┬────────────┘
     │ 7. Archive stored
     │
     │ 8. Delete from hot storage
     ▼
┌─────────────────┐
│   PostgreSQL    │
└────┬────────────┘
     │ 9. Old records deleted
     │
     │ 10. Update metadata
     ▼
┌─────────────────┐
│ Archive Catalog │
└─────────────────┘
```

## Error Handling & Retry Flows

### Failed Face Verification

```
1. Face verification fails (no match)
   ↓
2. Check failure reason:
   - Low quality photo → Ask user to retake
   - Multiple faces → Ask to position properly
   - No face detected → Check lighting
   - Liveness failed → Re-run liveness check
   - No match found → Offer manual verification option
   ↓
3. If 3 consecutive failures:
   - Flag for manual review
   - Notify manager
   - Allow temporary manual check-in
   ↓
4. Manager reviews:
   - Approve attendance manually
   - Request face re-enrollment
   - Investigate potential fraud
```

### Failed Notification Delivery

```
1. Notification send attempt
   ↓
2. Delivery fails (email bounce, SMS error, push token invalid)
   ↓
3. Log failure in database
   ↓
4. Retry logic:
   - Retry 1: After 5 minutes
   - Retry 2: After 30 minutes
   - Retry 3: After 2 hours
   ↓
5. If all retries fail:
   - Mark as failed
   - Send admin alert
   - Try alternative channel (email → SMS)
   ↓
6. Update user notification preferences
   (mark channel as invalid if repeatedly failing)
```

## Performance Optimization Flows

### Caching Strategy

```
Request Flow with Caching:

1. User requests dashboard data
   ↓
2. Check Redis cache
   ↓
3. Cache hit?
   Yes → Return cached data (fast)
   No → Continue to database
   ↓
4. Query PostgreSQL
   ↓
5. Store result in Redis (TTL: 5 minutes)
   ↓
6. Return data to user
   ↓
7. On attendance marked:
   - Invalidate relevant caches
   - Publish cache invalidation event
   ↓
8. All API instances update their caches
```

**Cached Data Examples:**
- User profile: TTL 1 hour
- Organization settings: TTL 30 minutes
- Today's attendance stats: TTL 5 minutes
- Department list: TTL 1 hour
- Work schedules: TTL 24 hours

## Data Consistency Patterns

### Eventual Consistency

Used for:
- Analytics data (slight delay acceptable)
- Notification delivery
- Audit logs
- Report generation

### Strong Consistency

Required for:
- Attendance records (critical timestamp accuracy)
- Leave balance (prevent over-allocation)
- User authentication
- Financial/payroll data

### Transaction Management

```typescript
async function markAttendance(data: AttendanceData) {
  // Use database transaction for consistency
  return await db.transaction(async (trx) => {
    // 1. Create attendance record
    const attendance = await trx.attendanceRecords.create(data);
    
    // 2. Update daily stats (materialized view refresh)
    await trx.raw('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_attendance');
    
    // 3. Insert audit log
    await trx.auditLogs.create({
      action: 'attendance.marked',
      resourceType: 'attendance',
      resourceId: attendance.id,
      userId: data.userId
    });
    
    // 4. If fails, entire transaction rolls back
    return attendance;
  });
}
```
