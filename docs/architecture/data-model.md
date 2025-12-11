# Data Model & Entity Relationship Diagram

## Overview

This document describes the complete data model for the Multi-Role Attendance Platform, including entity relationships, database schema, indexes, and data integrity constraints.

## Entity Relationship Diagram

```
┌─────────────────────┐
│   organizations     │
├─────────────────────┤
│ id (PK)            │
│ name               │
│ slug               │
│ settings (JSONB)   │
│ subscription_tier  │
│ created_at         │
│ updated_at         │
└─────────────────────┘
          │
          │ 1:N
          ▼
┌─────────────────────┐         ┌─────────────────────┐
│    departments      │         │       roles         │
├─────────────────────┤         ├─────────────────────┤
│ id (PK)            │         │ id (PK)            │
│ organization_id(FK)│         │ name               │
│ name               │         │ permissions (JSONB)│
│ parent_id (FK)     │◄────┐   │ is_system          │
│ manager_id (FK)    │     │   │ created_at         │
│ created_at         │     │   └─────────────────────┘
│ updated_at         │     │             │
└─────────────────────┘     │             │ M:N
          │                  │             ▼
          │ 1:N             │   ┌─────────────────────┐
          ▼                  │   │    user_roles       │
┌─────────────────────┐     │   ├─────────────────────┤
│       users         │     │   │ user_id (FK)       │
├─────────────────────┤     │   │ role_id (FK)       │
│ id (PK)            │     │   │ created_at         │
│ organization_id(FK)│◄────┤   └─────────────────────┘
│ department_id (FK) │─────┘             │
│ email              │                   │
│ password_hash      │                   │
│ first_name         │                   │
│ last_name          │                   │
│ phone              │                   │
│ employee_id        │                   │
│ status             │                   │
│ mfa_enabled        │                   │
│ mfa_secret         │                   │
│ last_login_at      │                   │
│ created_at         │                   │
│ updated_at         │                   │
└─────────────────────┘                   │
          │                               │
          │ 1:N                           │
          ▼                               │
┌─────────────────────┐                   │
│    user_faces       │                   │
├─────────────────────┤                   │
│ id (PK)            │                   │
│ user_id (FK)       │◄──────────────────┘
│ face_embedding     │
│ image_url          │
│ quality_score      │
│ is_primary         │
│ created_at         │
│ updated_at         │
└─────────────────────┘
          │
          │
          ▼
┌─────────────────────┐         ┌─────────────────────┐
│attendance_records   │         │   work_schedules    │
├─────────────────────┤         ├─────────────────────┤
│ id (PK)            │         │ id (PK)            │
│ user_id (FK)       │◄────┐   │ organization_id(FK)│
│ organization_id(FK)│     │   │ department_id (FK) │
│ check_in_time      │     │   │ name               │
│ check_out_time     │     │   │ start_time         │
│ check_in_type      │     │   │ end_time           │
│ check_out_type     │     │   │ days_of_week (JSONB)│
│ check_in_location  │     │   │ is_flexible        │
│ check_out_location │     │   │ created_at         │
│ check_in_face_id(FK)│    │   │ updated_at         │
│ check_out_face_id  │     │   └─────────────────────┘
│ status             │     │             │
│ notes              │     │             │ M:N
│ verified_by (FK)   │     │             ▼
│ created_at         │     │   ┌─────────────────────┐
│ updated_at         │     │   │user_work_schedules  │
└─────────────────────┘     │   ├─────────────────────┤
          │                  │   │ user_id (FK)       │
          │ 1:N             │   │ schedule_id (FK)   │
          ▼                  │   │ effective_from     │
┌─────────────────────┐     │   │ effective_until    │
│attendance_photos    │     │   │ created_at         │
├─────────────────────┤     │   └─────────────────────┘
│ id (PK)            │     │
│ attendance_id (FK) │─────┘
│ photo_url          │
│ photo_type         │
│ liveness_score     │
│ created_at         │
└─────────────────────┘

┌─────────────────────┐         ┌─────────────────────┐
│   leave_requests    │         │     leave_types     │
├─────────────────────┤         ├─────────────────────┤
│ id (PK)            │         │ id (PK)            │
│ user_id (FK)       │         │ organization_id(FK)│
│ leave_type_id (FK) │◄────────│ name               │
│ start_date         │         │ code               │
│ end_date           │         │ max_days_per_year  │
│ days_count         │         │ requires_approval  │
│ reason             │         │ is_paid            │
│ status             │         │ color              │
│ approved_by (FK)   │         │ created_at         │
│ approved_at        │         │ updated_at         │
│ rejection_reason   │         └─────────────────────┘
│ created_at         │
│ updated_at         │
└─────────────────────┘

┌─────────────────────┐         ┌─────────────────────┐
│   notifications     │         │notification_channels│
├─────────────────────┤         ├─────────────────────┤
│ id (PK)            │         │ id (PK)            │
│ user_id (FK)       │         │ user_id (FK)       │
│ type               │         │ channel_type       │
│ title              │         │ channel_value      │
│ message            │         │ is_verified        │
│ data (JSONB)       │         │ is_enabled         │
│ read_at            │         │ created_at         │
│ sent_at            │         │ updated_at         │
│ channel            │         └─────────────────────┘
│ status             │
│ created_at         │
└─────────────────────┘

┌─────────────────────┐         ┌─────────────────────┐
│    audit_logs       │         │   sessions          │
├─────────────────────┤         ├─────────────────────┤
│ id (PK)            │         │ id (PK)            │
│ user_id (FK)       │         │ user_id (FK)       │
│ organization_id(FK)│         │ token_hash         │
│ action             │         │ ip_address         │
│ resource_type      │         │ user_agent         │
│ resource_id        │         │ expires_at         │
│ changes (JSONB)    │         │ created_at         │
│ ip_address         │         │ updated_at         │
│ user_agent         │         └─────────────────────┘
│ created_at         │
└─────────────────────┘

┌─────────────────────┐         ┌─────────────────────┐
│      reports        │         │   report_schedules  │
├─────────────────────┤         ├─────────────────────┤
│ id (PK)            │         │ id (PK)            │
│ organization_id(FK)│         │ report_id (FK)     │
│ created_by (FK)    │         │ cron_expression    │
│ name               │         │ recipients (JSONB) │
│ type               │         │ is_active          │
│ parameters (JSONB) │         │ last_run_at        │
│ file_url           │         │ next_run_at        │
│ status             │         │ created_at         │
│ generated_at       │         │ updated_at         │
│ created_at         │         └─────────────────────┘
└─────────────────────┘

┌─────────────────────┐
│     holidays        │
├─────────────────────┤
│ id (PK)            │
│ organization_id(FK)│
│ name               │
│ date               │
│ is_recurring       │
│ is_mandatory       │
│ created_at         │
│ updated_at         │
└─────────────────────┘

┌─────────────────────┐
│    integrations     │
├─────────────────────┤
│ id (PK)            │
│ organization_id(FK)│
│ type               │
│ name               │
│ config (JSONB)     │
│ credentials (TEXT) │ -- Encrypted
│ is_active          │
│ last_sync_at       │
│ created_at         │
│ updated_at         │
└─────────────────────┘
```

## Database Tables

### Core Tables

#### `organizations`
Multi-tenant organization/company data.

```sql
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url VARCHAR(500),
    settings JSONB DEFAULT '{}',
    subscription_tier VARCHAR(50) DEFAULT 'free',
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    max_users INTEGER DEFAULT 50,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_organizations_slug ON organizations(slug);
CREATE INDEX idx_organizations_active ON organizations(is_active) WHERE is_active = true;
```

**Settings JSONB Structure:**
```json
{
  "timezone": "UTC",
  "dateFormat": "YYYY-MM-DD",
  "weekStartsOn": 1,
  "allowManualAttendance": false,
  "requireFaceRecognition": true,
  "requireLivenessCheck": true,
  "attendanceGracePeriodMinutes": 15,
  "overtimeEnabled": true,
  "geofencingEnabled": false,
  "geofenceRadius": 100
}
```

#### `departments`
Hierarchical department structure with self-referencing parent.

```sql
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    parent_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    manager_id UUID REFERENCES users(id) ON DELETE SET NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(organization_id, code)
);

CREATE INDEX idx_departments_org ON departments(organization_id);
CREATE INDEX idx_departments_parent ON departments(parent_id);
CREATE INDEX idx_departments_manager ON departments(manager_id);
```

#### `roles`
Role definitions with permissions stored as JSONB.

```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    permissions JSONB NOT NULL DEFAULT '[]',
    is_system BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- System roles: SUPER_ADMIN, ORG_ADMIN, MANAGER, EMPLOYEE
```

**Permissions Array Structure:**
```json
[
  "users:read",
  "users:create",
  "users:update",
  "users:delete",
  "attendance:read",
  "attendance:create",
  "attendance:update",
  "attendance:verify",
  "reports:read",
  "reports:create",
  "reports:export",
  "settings:read",
  "settings:update",
  "departments:manage",
  "roles:manage"
]
```

#### `users`
Core user table with authentication and profile data.

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    employee_id VARCHAR(50),
    avatar_url VARCHAR(500),
    status VARCHAR(20) DEFAULT 'active',
    mfa_enabled BOOLEAN DEFAULT false,
    mfa_secret VARCHAR(255),
    email_verified_at TIMESTAMP WITH TIME ZONE,
    last_login_at TIMESTAMP WITH TIME ZONE,
    last_login_ip VARCHAR(45),
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(organization_id, email),
    UNIQUE(organization_id, employee_id)
);

CREATE INDEX idx_users_org ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_employee_id ON users(employee_id);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_department ON users(department_id);
```

**Status Enum:** `active`, `inactive`, `suspended`, `pending`

#### `user_roles`
Many-to-many relationship between users and roles.

```sql
CREATE TABLE user_roles (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role_id);
```

#### `user_faces`
Facial recognition data with embeddings.

```sql
CREATE TABLE user_faces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    face_embedding VECTOR(128), -- Using pgvector extension
    embedding_model VARCHAR(50) DEFAULT 'facenet',
    image_url VARCHAR(500),
    thumbnail_url VARCHAR(500),
    quality_score DECIMAL(5,2),
    is_primary BOOLEAN DEFAULT false,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_user_faces_user ON user_faces(user_id);
CREATE INDEX idx_user_faces_primary ON user_faces(user_id, is_primary) WHERE is_primary = true;

-- Vector similarity search index (requires pgvector extension)
CREATE INDEX idx_user_faces_embedding ON user_faces USING ivfflat (face_embedding vector_cosine_ops);
```

**Metadata JSONB Structure:**
```json
{
  "faceDetectionConfidence": 0.98,
  "landmarks": {
    "leftEye": [120, 150],
    "rightEye": [180, 150],
    "nose": [150, 180],
    "leftMouth": [130, 210],
    "rightMouth": [170, 210]
  },
  "enrollmentDevice": "web",
  "imageWidth": 640,
  "imageHeight": 480
}
```

### Attendance Tables

#### `attendance_records`
Core attendance check-in/check-out records.

```sql
CREATE TABLE attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    check_in_time TIMESTAMP WITH TIME ZONE NOT NULL,
    check_out_time TIMESTAMP WITH TIME ZONE,
    check_in_type VARCHAR(20) NOT NULL DEFAULT 'face',
    check_out_type VARCHAR(20),
    check_in_location JSONB,
    check_out_location JSONB,
    check_in_face_id UUID REFERENCES user_faces(id),
    check_out_face_id UUID REFERENCES user_faces(id),
    status VARCHAR(20) DEFAULT 'present',
    work_duration_minutes INTEGER,
    overtime_minutes INTEGER DEFAULT 0,
    notes TEXT,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_attendance_user ON attendance_records(user_id);
CREATE INDEX idx_attendance_org ON attendance_records(organization_id);
CREATE INDEX idx_attendance_check_in ON attendance_records(check_in_time DESC);
CREATE INDEX idx_attendance_user_date ON attendance_records(user_id, check_in_time DESC);
CREATE INDEX idx_attendance_status ON attendance_records(status);
```

**Check-in/Check-out Type Enum:** `face`, `manual`, `qr`, `nfc`, `biometric`

**Status Enum:** `present`, `late`, `early_leave`, `absent`, `half_day`, `on_leave`

**Location JSONB Structure:**
```json
{
  "latitude": 37.7749,
  "longitude": -122.4194,
  "accuracy": 10,
  "address": "123 Main St, San Francisco, CA"
}
```

#### `attendance_photos`
Photos captured during check-in/check-out with liveness scores.

```sql
CREATE TABLE attendance_photos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attendance_record_id UUID NOT NULL REFERENCES attendance_records(id) ON DELETE CASCADE,
    photo_url VARCHAR(500) NOT NULL,
    photo_type VARCHAR(20) NOT NULL,
    liveness_score DECIMAL(5,2),
    face_match_score DECIMAL(5,2),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_attendance_photos_record ON attendance_photos(attendance_record_id);
CREATE INDEX idx_attendance_photos_type ON attendance_photos(photo_type);
```

**Photo Type Enum:** `check_in`, `check_out`, `liveness_check`

#### `work_schedules`
Configurable work schedules.

```sql
CREATE TABLE work_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(100) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_duration_minutes INTEGER DEFAULT 0,
    days_of_week JSONB NOT NULL DEFAULT '[1,2,3,4,5]',
    is_flexible BOOLEAN DEFAULT false,
    grace_period_minutes INTEGER DEFAULT 0,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_work_schedules_org ON work_schedules(organization_id);
CREATE INDEX idx_work_schedules_dept ON work_schedules(department_id);
```

**Days of Week:** JSON array `[1,2,3,4,5]` where 1=Monday, 7=Sunday

#### `user_work_schedules`
Assignment of work schedules to users with effective dates.

```sql
CREATE TABLE user_work_schedules (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    work_schedule_id UUID NOT NULL REFERENCES work_schedules(id) ON DELETE CASCADE,
    effective_from DATE NOT NULL,
    effective_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (user_id, work_schedule_id, effective_from)
);

CREATE INDEX idx_user_work_schedules_user ON user_work_schedules(user_id);
CREATE INDEX idx_user_work_schedules_effective ON user_work_schedules(effective_from, effective_until);
```

### Leave Management Tables

#### `leave_types`
Configurable leave types per organization.

```sql
CREATE TABLE leave_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL,
    max_days_per_year INTEGER,
    requires_approval BOOLEAN DEFAULT true,
    is_paid BOOLEAN DEFAULT true,
    color VARCHAR(7) DEFAULT '#3B82F6',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(organization_id, code)
);

CREATE INDEX idx_leave_types_org ON leave_types(organization_id);
```

#### `leave_requests`
Employee leave requests and approvals.

```sql
CREATE TABLE leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    leave_type_id UUID NOT NULL REFERENCES leave_types(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_count DECIMAL(4,2) NOT NULL,
    reason TEXT,
    status VARCHAR(20) DEFAULT 'pending',
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP WITH TIME ZONE,
    rejection_reason TEXT,
    attachments JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_leave_requests_user ON leave_requests(user_id);
CREATE INDEX idx_leave_requests_status ON leave_requests(status);
CREATE INDEX idx_leave_requests_dates ON leave_requests(start_date, end_date);
```

**Status Enum:** `pending`, `approved`, `rejected`, `cancelled`

### Notification Tables

#### `notifications`
System notifications for users.

```sql
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    channel VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    read_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, read_at) WHERE read_at IS NULL;
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
```

**Type Examples:** `attendance_marked`, `leave_approved`, `leave_rejected`, `late_arrival`, `report_ready`

**Channel Enum:** `in_app`, `email`, `sms`, `push`

**Status Enum:** `pending`, `sent`, `failed`, `read`

#### `notification_channels`
User notification channel preferences.

```sql
CREATE TABLE notification_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel_type VARCHAR(20) NOT NULL,
    channel_value VARCHAR(255) NOT NULL,
    is_verified BOOLEAN DEFAULT false,
    is_enabled BOOLEAN DEFAULT true,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, channel_type, channel_value)
);

CREATE INDEX idx_notification_channels_user ON notification_channels(user_id);
```

**Channel Type Enum:** `email`, `sms`, `push`, `slack`, `teams`

### Reports & Analytics Tables

#### `reports`
Generated reports.

```sql
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    parameters JSONB NOT NULL,
    file_url VARCHAR(500),
    file_format VARCHAR(10),
    status VARCHAR(20) DEFAULT 'pending',
    error_message TEXT,
    row_count INTEGER,
    file_size_bytes BIGINT,
    generated_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_reports_org ON reports(organization_id);
CREATE INDEX idx_reports_created_by ON reports(created_by);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_created ON reports(created_at DESC);
```

**Type Examples:** `attendance_summary`, `user_attendance`, `late_arrivals`, `leave_balance`, `department_stats`

**Status Enum:** `pending`, `processing`, `completed`, `failed`, `expired`

#### `report_schedules`
Scheduled recurring reports.

```sql
CREATE TABLE report_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES users(id),
    name VARCHAR(255) NOT NULL,
    report_type VARCHAR(50) NOT NULL,
    parameters JSONB NOT NULL,
    cron_expression VARCHAR(100) NOT NULL,
    recipients JSONB NOT NULL,
    file_format VARCHAR(10) DEFAULT 'pdf',
    is_active BOOLEAN DEFAULT true,
    last_run_at TIMESTAMP WITH TIME ZONE,
    next_run_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_report_schedules_org ON report_schedules(organization_id);
CREATE INDEX idx_report_schedules_next_run ON report_schedules(next_run_at) WHERE is_active = true;
```

**Recipients JSONB Structure:**
```json
{
  "emails": ["admin@example.com", "manager@example.com"],
  "userIds": ["uuid1", "uuid2"],
  "roleIds": ["uuid3"]
}
```

### System Tables

#### `audit_logs`
Comprehensive audit trail for compliance.

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    changes JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_org ON audit_logs(organization_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
```

**Action Examples:** `user.created`, `user.updated`, `attendance.marked`, `role.assigned`, `report.generated`

#### `sessions`
User session management.

```sql
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    refresh_token_hash VARCHAR(255),
    ip_address VARCHAR(45),
    user_agent TEXT,
    device_info JSONB,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_user ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token_hash);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
```

#### `holidays`
Organization-specific holidays.

```sql
CREATE TABLE holidays (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    is_recurring BOOLEAN DEFAULT false,
    is_mandatory BOOLEAN DEFAULT true,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(organization_id, date)
);

CREATE INDEX idx_holidays_org ON holidays(organization_id);
CREATE INDEX idx_holidays_date ON holidays(date);
```

#### `integrations`
Third-party system integrations.

```sql
CREATE TABLE integrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    config JSONB NOT NULL DEFAULT '{}',
    credentials TEXT, -- Encrypted credentials
    is_active BOOLEAN DEFAULT true,
    last_sync_at TIMESTAMP WITH TIME ZONE,
    sync_status VARCHAR(20),
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_integrations_org ON integrations(organization_id);
CREATE INDEX idx_integrations_type ON integrations(type);
```

**Integration Types:** `hrms`, `payroll`, `slack`, `teams`, `zapier`, `webhook`

## Database Optimization

### Partitioning Strategy

For large-scale deployments (10k+ users), partition the following tables:

```sql
-- Partition attendance_records by month
CREATE TABLE attendance_records_2024_01 PARTITION OF attendance_records
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Partition audit_logs by month
CREATE TABLE audit_logs_2024_01 PARTITION OF audit_logs
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

-- Partition notifications by month
CREATE TABLE notifications_2024_01 PARTITION OF notifications
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### Materialized Views

Pre-computed views for performance:

```sql
-- Daily attendance summary
CREATE MATERIALIZED VIEW mv_daily_attendance AS
SELECT 
    organization_id,
    user_id,
    DATE(check_in_time) as attendance_date,
    status,
    COUNT(*) as record_count,
    SUM(work_duration_minutes) as total_minutes
FROM attendance_records
GROUP BY organization_id, user_id, DATE(check_in_time), status;

CREATE INDEX idx_mv_daily_attendance ON mv_daily_attendance(organization_id, user_id, attendance_date);

-- Monthly user statistics
CREATE MATERIALIZED VIEW mv_monthly_user_stats AS
SELECT 
    user_id,
    DATE_TRUNC('month', check_in_time) as month,
    COUNT(*) as days_present,
    COUNT(*) FILTER (WHERE status = 'late') as days_late,
    SUM(work_duration_minutes) as total_work_minutes,
    SUM(overtime_minutes) as total_overtime_minutes
FROM attendance_records
WHERE status != 'absent'
GROUP BY user_id, DATE_TRUNC('month', check_in_time);
```

## Data Retention Policy

- **Attendance Records**: Retain for 7 years (compliance)
- **Audit Logs**: Retain for 5 years
- **Notifications**: Retain for 90 days (archived after 30 days)
- **Sessions**: Auto-expire based on `expires_at`
- **Reports**: Retain for 1 year unless marked for longer retention
- **Face Images**: Retain for user lifetime + 30 days after deletion

## Backup Strategy

- **Full backup**: Daily at 2 AM UTC
- **Incremental backup**: Every 6 hours
- **Point-in-time recovery**: Enabled with 30-day retention
- **Cross-region replication**: Enabled for disaster recovery
- **Backup encryption**: AES-256 encryption at rest

## Security Considerations

### Row-Level Security (RLS)

```sql
-- Enable RLS on organizations
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_isolation ON organizations
    USING (id = current_setting('app.current_organization_id')::UUID);

-- Enable RLS on users
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_org_isolation ON users
    USING (organization_id = current_setting('app.current_organization_id')::UUID);
```

### Encrypted Columns

- `users.password_hash`: Argon2id hashing
- `users.mfa_secret`: AES-256-GCM encryption
- `integrations.credentials`: AES-256-GCM encryption
- `user_faces.face_embedding`: Optional encryption at rest

### Data Anonymization

For GDPR compliance, implement anonymization on user deletion:

```sql
-- Anonymize user data on deletion
UPDATE users SET
    email = 'deleted_' || id || '@anonymized.local',
    first_name = 'Deleted',
    last_name = 'User',
    phone = NULL,
    avatar_url = NULL,
    mfa_secret = NULL
WHERE id = <user_id>;
```
