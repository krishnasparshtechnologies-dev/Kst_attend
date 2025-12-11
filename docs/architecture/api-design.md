# API Design Specification

## Overview

The Multi-Role Attendance Platform exposes a hybrid API architecture:
- **GraphQL**: Primary API for complex queries and real-time subscriptions
- **REST**: Secondary API for simple operations and external integrations
- **WebSocket**: Real-time updates for notifications and live attendance data

## Base URLs

- **Production**: `https://api.attendance.example.com`
- **Staging**: `https://api-staging.attendance.example.com`
- **Development**: `http://localhost:3000/api`

## Authentication

All API requests require authentication via JWT tokens.

### Authentication Flow

```
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "securePassword123",
  "organizationSlug": "acme-corp"
}

Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 3600,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "roles": ["EMPLOYEE"]
  }
}
```

### Token Refresh

```
POST /api/auth/refresh
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}

Response:
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "expiresIn": 3600
}
```

### Authorization Header

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

## REST API Endpoints

### Authentication & Authorization

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "securePassword123",
  "firstName": "Jane",
  "lastName": "Smith",
  "organizationSlug": "acme-corp"
}

Response: 201 Created
{
  "id": "uuid",
  "email": "newuser@example.com",
  "firstName": "Jane",
  "lastName": "Smith",
  "status": "pending"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "organizationSlug": "acme-corp",
  "mfaCode": "123456" // Optional if MFA enabled
}

Response: 200 OK
{
  "accessToken": "...",
  "refreshToken": "...",
  "expiresIn": 3600,
  "user": { ... }
}
```

#### Logout
```http
POST /api/auth/logout
Authorization: Bearer {token}

Response: 200 OK
{
  "message": "Logged out successfully"
}
```

#### Enable MFA
```http
POST /api/auth/mfa/enable
Authorization: Bearer {token}

Response: 200 OK
{
  "secret": "JBSWY3DPEHPK3PXP",
  "qrCode": "data:image/png;base64,...",
  "backupCodes": ["12345678", "87654321", ...]
}
```

#### Verify MFA
```http
POST /api/auth/mfa/verify
Authorization: Bearer {token}

{
  "code": "123456"
}

Response: 200 OK
{
  "verified": true
}
```

### User Management

#### List Users
```http
GET /api/users?page=1&limit=20&search=john&departmentId=uuid&status=active
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [
    {
      "id": "uuid",
      "email": "john@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "employeeId": "EMP001",
      "department": { "id": "uuid", "name": "Engineering" },
      "roles": ["EMPLOYEE"],
      "status": "active",
      "avatarUrl": "https://...",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

#### Get User
```http
GET /api/users/:id
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "uuid",
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "employeeId": "EMP001",
  "phone": "+1234567890",
  "department": { ... },
  "roles": [ ... ],
  "workSchedule": { ... },
  "status": "active",
  "mfaEnabled": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

#### Create User
```http
POST /api/users
Authorization: Bearer {token}
Content-Type: application/json

{
  "email": "newuser@example.com",
  "password": "securePassword123",
  "firstName": "Jane",
  "lastName": "Smith",
  "employeeId": "EMP002",
  "phone": "+1234567890",
  "departmentId": "uuid",
  "roleIds": ["uuid"],
  "workScheduleId": "uuid"
}

Response: 201 Created
{
  "id": "uuid",
  "email": "newuser@example.com",
  ...
}
```

#### Update User
```http
PATCH /api/users/:id
Authorization: Bearer {token}
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Smith-Doe",
  "phone": "+0987654321",
  "departmentId": "new-uuid"
}

Response: 200 OK
{
  "id": "uuid",
  "firstName": "Jane",
  "lastName": "Smith-Doe",
  ...
}
```

#### Delete User
```http
DELETE /api/users/:id
Authorization: Bearer {token}

Response: 204 No Content
```

#### Bulk Import Users
```http
POST /api/users/bulk-import
Authorization: Bearer {token}
Content-Type: multipart/form-data

file: users.csv

Response: 200 OK
{
  "imported": 50,
  "failed": 2,
  "errors": [
    {
      "row": 10,
      "email": "invalid@email",
      "error": "Email already exists"
    }
  ]
}
```

### Face Enrollment

#### Enroll Face
```http
POST /api/users/:id/faces
Authorization: Bearer {token}
Content-Type: multipart/form-data

image: face-photo.jpg

Response: 201 Created
{
  "id": "uuid",
  "userId": "uuid",
  "qualityScore": 0.95,
  "isPrimary": true,
  "imageUrl": "https://storage.../face.jpg",
  "thumbnailUrl": "https://storage.../thumb.jpg"
}
```

#### List User Faces
```http
GET /api/users/:id/faces
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [
    {
      "id": "uuid",
      "qualityScore": 0.95,
      "isPrimary": true,
      "imageUrl": "...",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### Delete Face
```http
DELETE /api/users/:id/faces/:faceId
Authorization: Bearer {token}

Response: 204 No Content
```

### Attendance

#### Mark Attendance (Face Recognition)
```http
POST /api/attendance/check-in
Authorization: Bearer {token}
Content-Type: multipart/form-data

image: selfie.jpg
location: {"latitude": 37.7749, "longitude": -122.4194}
type: face

Response: 201 Created
{
  "id": "uuid",
  "userId": "uuid",
  "checkInTime": "2024-01-15T09:00:00Z",
  "checkInType": "face",
  "status": "present",
  "livenessScore": 0.98,
  "faceMatchScore": 0.95,
  "location": { ... }
}
```

#### Check Out
```http
POST /api/attendance/check-out
Authorization: Bearer {token}
Content-Type: multipart/form-data

image: selfie.jpg
location: {"latitude": 37.7749, "longitude": -122.4194}
attendanceId: uuid

Response: 200 OK
{
  "id": "uuid",
  "checkInTime": "2024-01-15T09:00:00Z",
  "checkOutTime": "2024-01-15T17:30:00Z",
  "workDurationMinutes": 510,
  "overtimeMinutes": 30,
  "status": "present"
}
```

#### Manual Attendance (Managers only)
```http
POST /api/attendance/manual
Authorization: Bearer {token}
Content-Type: application/json

{
  "userId": "uuid",
  "checkInTime": "2024-01-15T09:00:00Z",
  "checkOutTime": "2024-01-15T17:00:00Z",
  "status": "present",
  "notes": "Marked manually due to camera issue"
}

Response: 201 Created
{
  "id": "uuid",
  "checkInType": "manual",
  "verifiedBy": "manager-uuid",
  ...
}
```

#### List Attendance Records
```http
GET /api/attendance?userId=uuid&startDate=2024-01-01&endDate=2024-01-31&status=present
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [
    {
      "id": "uuid",
      "user": { "id": "uuid", "firstName": "John", "lastName": "Doe" },
      "checkInTime": "2024-01-15T09:00:00Z",
      "checkOutTime": "2024-01-15T17:00:00Z",
      "status": "present",
      "workDurationMinutes": 480
    }
  ],
  "meta": { ... }
}
```

#### Get Attendance Record
```http
GET /api/attendance/:id
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "uuid",
  "user": { ... },
  "checkInTime": "2024-01-15T09:00:00Z",
  "checkOutTime": "2024-01-15T17:00:00Z",
  "checkInType": "face",
  "checkInLocation": { ... },
  "photos": [
    {
      "id": "uuid",
      "photoUrl": "...",
      "photoType": "check_in",
      "livenessScore": 0.98
    }
  ],
  "status": "present",
  "workDurationMinutes": 480
}
```

#### Update Attendance
```http
PATCH /api/attendance/:id
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "half_day",
  "notes": "Left early due to personal emergency"
}

Response: 200 OK
{
  "id": "uuid",
  "status": "half_day",
  "notes": "...",
  ...
}
```

#### Attendance Summary
```http
GET /api/attendance/summary?userId=uuid&month=2024-01
Authorization: Bearer {token}

Response: 200 OK
{
  "userId": "uuid",
  "month": "2024-01",
  "totalDays": 31,
  "workingDays": 22,
  "daysPresent": 20,
  "daysAbsent": 2,
  "daysLate": 3,
  "totalWorkMinutes": 9600,
  "totalOvertimeMinutes": 120,
  "attendancePercentage": 90.9
}
```

### Leave Management

#### Create Leave Request
```http
POST /api/leave-requests
Authorization: Bearer {token}
Content-Type: application/json

{
  "leaveTypeId": "uuid",
  "startDate": "2024-02-01",
  "endDate": "2024-02-05",
  "reason": "Family vacation",
  "attachments": ["https://..."]
}

Response: 201 Created
{
  "id": "uuid",
  "leaveType": { "id": "uuid", "name": "Annual Leave" },
  "startDate": "2024-02-01",
  "endDate": "2024-02-05",
  "daysCount": 5,
  "status": "pending"
}
```

#### Approve Leave Request
```http
POST /api/leave-requests/:id/approve
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "uuid",
  "status": "approved",
  "approvedBy": { "id": "uuid", "name": "Manager Name" },
  "approvedAt": "2024-01-20T10:00:00Z"
}
```

#### Reject Leave Request
```http
POST /api/leave-requests/:id/reject
Authorization: Bearer {token}
Content-Type: application/json

{
  "reason": "Insufficient leave balance"
}

Response: 200 OK
{
  "id": "uuid",
  "status": "rejected",
  "rejectionReason": "Insufficient leave balance"
}
```

#### List Leave Requests
```http
GET /api/leave-requests?userId=uuid&status=pending&startDate=2024-01-01
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [ ... ],
  "meta": { ... }
}
```

#### Leave Balance
```http
GET /api/leave-requests/balance/:userId
Authorization: Bearer {token}

Response: 200 OK
{
  "userId": "uuid",
  "year": 2024,
  "balances": [
    {
      "leaveType": { "id": "uuid", "name": "Annual Leave" },
      "allocated": 20,
      "used": 5,
      "pending": 2,
      "available": 13
    }
  ]
}
```

### Reports

#### Generate Report
```http
POST /api/reports/generate
Authorization: Bearer {token}
Content-Type: application/json

{
  "type": "attendance_summary",
  "format": "pdf",
  "parameters": {
    "startDate": "2024-01-01",
    "endDate": "2024-01-31",
    "departmentId": "uuid",
    "includeCharts": true
  }
}

Response: 202 Accepted
{
  "id": "uuid",
  "status": "processing",
  "estimatedCompletionTime": "2024-01-15T10:05:00Z"
}
```

#### Get Report
```http
GET /api/reports/:id
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "uuid",
  "name": "Attendance Summary - January 2024",
  "type": "attendance_summary",
  "status": "completed",
  "fileUrl": "https://storage.../report.pdf",
  "fileFormat": "pdf",
  "fileSize": 1024000,
  "generatedAt": "2024-01-15T10:05:00Z",
  "expiresAt": "2024-02-15T10:05:00Z"
}
```

#### List Reports
```http
GET /api/reports?type=attendance_summary&status=completed
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [ ... ],
  "meta": { ... }
}
```

#### Schedule Report
```http
POST /api/reports/schedules
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Monthly Attendance Report",
  "reportType": "attendance_summary",
  "cronExpression": "0 0 1 * *",
  "parameters": { ... },
  "recipients": {
    "emails": ["admin@example.com"],
    "roleIds": ["manager-role-uuid"]
  },
  "fileFormat": "pdf"
}

Response: 201 Created
{
  "id": "uuid",
  "name": "Monthly Attendance Report",
  "nextRunAt": "2024-02-01T00:00:00Z"
}
```

### Notifications

#### List Notifications
```http
GET /api/notifications?read=false&page=1&limit=20
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [
    {
      "id": "uuid",
      "type": "attendance_marked",
      "title": "Attendance Marked",
      "message": "Your attendance for today has been recorded",
      "data": { "attendanceId": "uuid" },
      "readAt": null,
      "createdAt": "2024-01-15T09:00:00Z"
    }
  ],
  "meta": {
    "unreadCount": 5,
    ...
  }
}
```

#### Mark as Read
```http
PATCH /api/notifications/:id/read
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "uuid",
  "readAt": "2024-01-15T10:00:00Z"
}
```

#### Mark All as Read
```http
POST /api/notifications/read-all
Authorization: Bearer {token}

Response: 200 OK
{
  "count": 10
}
```

### Analytics

#### Dashboard Stats
```http
GET /api/analytics/dashboard?period=today
Authorization: Bearer {token}

Response: 200 OK
{
  "period": "today",
  "date": "2024-01-15",
  "stats": {
    "totalEmployees": 100,
    "present": 85,
    "absent": 10,
    "onLeave": 5,
    "late": 8,
    "attendanceRate": 85.0
  },
  "trends": {
    "presentChange": +5,
    "attendanceRateChange": +2.5
  }
}
```

#### Attendance Trends
```http
GET /api/analytics/trends?type=attendance&period=monthly&year=2024
Authorization: Bearer {token}

Response: 200 OK
{
  "period": "monthly",
  "year": 2024,
  "data": [
    {
      "month": "2024-01",
      "totalEmployees": 100,
      "averageAttendanceRate": 88.5,
      "totalWorkHours": 16800,
      "totalOvertimeHours": 240
    }
  ]
}
```

### Organizations & Departments

#### Get Organization
```http
GET /api/organizations/:id
Authorization: Bearer {token}

Response: 200 OK
{
  "id": "uuid",
  "name": "Acme Corp",
  "slug": "acme-corp",
  "logoUrl": "...",
  "settings": { ... },
  "subscriptionTier": "enterprise",
  "maxUsers": 1000
}
```

#### Update Organization Settings
```http
PATCH /api/organizations/:id/settings
Authorization: Bearer {token}
Content-Type: application/json

{
  "timezone": "America/New_York",
  "requireFaceRecognition": true,
  "attendanceGracePeriodMinutes": 10
}

Response: 200 OK
{
  "id": "uuid",
  "settings": { ... }
}
```

#### List Departments
```http
GET /api/departments?organizationId=uuid
Authorization: Bearer {token}

Response: 200 OK
{
  "data": [
    {
      "id": "uuid",
      "name": "Engineering",
      "code": "ENG",
      "manager": { "id": "uuid", "name": "John Doe" },
      "employeeCount": 25,
      "parentDepartment": null
    }
  ]
}
```

#### Create Department
```http
POST /api/departments
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Engineering",
  "code": "ENG",
  "managerId": "uuid",
  "parentId": null
}

Response: 201 Created
{
  "id": "uuid",
  "name": "Engineering",
  ...
}
```

## GraphQL API

### Endpoint
```
POST /api/graphql
Authorization: Bearer {token}
```

### Schema Overview

```graphql
type Query {
  # Users
  user(id: ID!): User
  users(filter: UserFilter, pagination: Pagination): UserConnection!
  me: User!
  
  # Attendance
  attendanceRecord(id: ID!): AttendanceRecord
  attendanceRecords(filter: AttendanceFilter, pagination: Pagination): AttendanceConnection!
  attendanceSummary(userId: ID!, month: String!): AttendanceSummary!
  
  # Leave
  leaveRequest(id: ID!): LeaveRequest
  leaveRequests(filter: LeaveFilter, pagination: Pagination): LeaveRequestConnection!
  leaveBalance(userId: ID!): [LeaveBalance!]!
  
  # Reports
  report(id: ID!): Report
  reports(filter: ReportFilter, pagination: Pagination): ReportConnection!
  
  # Analytics
  dashboardStats(period: AnalyticsPeriod!): DashboardStats!
  attendanceTrends(period: TrendPeriod!, year: Int!): [AttendanceTrend!]!
  
  # Organization
  organization(id: ID!): Organization
  departments(organizationId: ID!): [Department!]!
  
  # Notifications
  notifications(filter: NotificationFilter, pagination: Pagination): NotificationConnection!
}

type Mutation {
  # Auth
  login(input: LoginInput!): AuthPayload!
  register(input: RegisterInput!): AuthPayload!
  refreshToken(refreshToken: String!): AuthPayload!
  logout: Boolean!
  enableMFA: MFASetup!
  verifyMFA(code: String!): Boolean!
  
  # Users
  createUser(input: CreateUserInput!): User!
  updateUser(id: ID!, input: UpdateUserInput!): User!
  deleteUser(id: ID!): Boolean!
  
  # Face Enrollment
  enrollFace(userId: ID!, image: Upload!): UserFace!
  deleteFace(userId: ID!, faceId: ID!): Boolean!
  
  # Attendance
  checkIn(input: CheckInInput!): AttendanceRecord!
  checkOut(input: CheckOutInput!): AttendanceRecord!
  createManualAttendance(input: ManualAttendanceInput!): AttendanceRecord!
  updateAttendance(id: ID!, input: UpdateAttendanceInput!): AttendanceRecord!
  
  # Leave
  createLeaveRequest(input: CreateLeaveRequestInput!): LeaveRequest!
  approveLeaveRequest(id: ID!): LeaveRequest!
  rejectLeaveRequest(id: ID!, reason: String!): LeaveRequest!
  
  # Reports
  generateReport(input: GenerateReportInput!): Report!
  scheduleReport(input: ScheduleReportInput!): ReportSchedule!
  
  # Notifications
  markNotificationRead(id: ID!): Notification!
  markAllNotificationsRead: Int!
  
  # Organization
  updateOrganizationSettings(id: ID!, settings: OrganizationSettingsInput!): Organization!
  createDepartment(input: CreateDepartmentInput!): Department!
  updateDepartment(id: ID!, input: UpdateDepartmentInput!): Department!
}

type Subscription {
  notificationReceived(userId: ID!): Notification!
  attendanceMarked(organizationId: ID!): AttendanceRecord!
  leaveRequestStatusChanged(userId: ID!): LeaveRequest!
}
```

### Example Queries

#### Get Current User with Attendance
```graphql
query GetMeWithAttendance {
  me {
    id
    email
    firstName
    lastName
    employeeId
    department {
      id
      name
      manager {
        id
        firstName
        lastName
      }
    }
    roles {
      id
      name
      permissions
    }
    attendanceRecords(
      filter: { startDate: "2024-01-01", endDate: "2024-01-31" }
      pagination: { limit: 31 }
    ) {
      edges {
        node {
          id
          checkInTime
          checkOutTime
          status
          workDurationMinutes
        }
      }
      totalCount
    }
  }
}
```

#### Get Attendance Summary
```graphql
query GetAttendanceSummary($userId: ID!, $month: String!) {
  attendanceSummary(userId: $userId, month: $month) {
    userId
    month
    totalDays
    workingDays
    daysPresent
    daysAbsent
    daysLate
    totalWorkMinutes
    totalOvertimeMinutes
    attendancePercentage
  }
}
```

### Example Mutations

#### Mark Attendance
```graphql
mutation CheckIn($input: CheckInInput!) {
  checkIn(input: $input) {
    id
    checkInTime
    status
    livenessScore
    faceMatchScore
    location {
      latitude
      longitude
      address
    }
  }
}

# Variables
{
  "input": {
    "image": "base64_or_file_upload",
    "location": {
      "latitude": 37.7749,
      "longitude": -122.4194
    },
    "type": "FACE"
  }
}
```

#### Create Leave Request
```graphql
mutation CreateLeaveRequest($input: CreateLeaveRequestInput!) {
  createLeaveRequest(input: $input) {
    id
    leaveType {
      id
      name
      color
    }
    startDate
    endDate
    daysCount
    status
    reason
  }
}
```

### Subscriptions

#### Real-time Notifications
```graphql
subscription OnNotification($userId: ID!) {
  notificationReceived(userId: $userId) {
    id
    type
    title
    message
    data
    createdAt
  }
}
```

## WebSocket API

### Connection
```
wss://api.attendance.example.com/ws
```

### Authentication
Send authentication message immediately after connection:
```json
{
  "type": "auth",
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

### Subscribe to Events
```json
{
  "type": "subscribe",
  "channel": "notifications",
  "userId": "uuid"
}
```

### Event Types
- `notification.received`: New notification for user
- `attendance.marked`: Attendance record created/updated
- `leave.status_changed`: Leave request status changed
- `user.online`: User came online
- `user.offline`: User went offline

## Rate Limiting

- **Anonymous requests**: 60 requests/hour
- **Authenticated requests**: 1000 requests/hour
- **Face recognition endpoints**: 100 requests/hour per user
- **Report generation**: 10 concurrent reports per organization

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 995
X-RateLimit-Reset: 1640995200
```

## Error Handling

### Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [
      {
        "field": "email",
        "message": "Email is required"
      }
    ],
    "timestamp": "2024-01-15T10:00:00Z",
    "path": "/api/users",
    "requestId": "req_abc123"
  }
}
```

### Error Codes
- `AUTHENTICATION_ERROR`: Invalid or missing authentication
- `AUTHORIZATION_ERROR`: Insufficient permissions
- `VALIDATION_ERROR`: Request validation failed
- `NOT_FOUND`: Resource not found
- `CONFLICT`: Resource conflict (e.g., duplicate email)
- `RATE_LIMIT_EXCEEDED`: Too many requests
- `INTERNAL_ERROR`: Server error
- `SERVICE_UNAVAILABLE`: Service temporarily unavailable

## Pagination

### Cursor-based Pagination (Recommended)
```http
GET /api/users?limit=20&cursor=eyJpZCI6InV1aWQifQ==
```

Response:
```json
{
  "data": [...],
  "meta": {
    "hasNextPage": true,
    "hasPreviousPage": false,
    "startCursor": "eyJpZCI6InV1aWQxIn0=",
    "endCursor": "eyJpZCI6InV1aWQyMCJ9"
  }
}
```

### Offset-based Pagination
```http
GET /api/users?page=2&limit=20
```

Response:
```json
{
  "data": [...],
  "meta": {
    "page": 2,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

## Filtering & Sorting

### Filtering
```http
GET /api/users?filter[status]=active&filter[departmentId]=uuid&filter[search]=john
```

### Sorting
```http
GET /api/users?sort=-createdAt,firstName
```
Use `-` prefix for descending order.

## API Versioning

Version is included in the URL:
```
/api/v1/users
/api/v2/users
```

Current version: `v1`

Version deprecation policy: 6 months notice before sunset.

## Webhooks

Organizations can configure webhooks for events:

### Webhook Event Types
- `user.created`
- `user.updated`
- `attendance.marked`
- `leave.approved`
- `leave.rejected`
- `report.generated`

### Webhook Payload
```json
{
  "id": "evt_123",
  "type": "attendance.marked",
  "timestamp": "2024-01-15T09:00:00Z",
  "data": {
    "attendanceRecord": { ... }
  },
  "organizationId": "uuid"
}
```

### Webhook Signature
Requests include `X-Webhook-Signature` header with HMAC-SHA256 signature.

## SDK & Client Libraries

Official SDKs:
- **JavaScript/TypeScript**: `@attendance-platform/sdk`
- **Python**: `attendance-platform-sdk`
- **Java**: `com.attendance.sdk`
- **C#**: `AttendancePlatform.SDK`

Example usage (TypeScript):
```typescript
import { AttendanceClient } from '@attendance-platform/sdk';

const client = new AttendanceClient({
  apiKey: process.env.API_KEY,
  baseUrl: 'https://api.attendance.example.com'
});

const user = await client.users.get('uuid');
const attendance = await client.attendance.checkIn({
  image: imageFile,
  location: { latitude: 37.7749, longitude: -122.4194 }
});
```
