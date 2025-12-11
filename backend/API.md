# Auth RBAC API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication

Most endpoints require authentication via JWT Bearer token in the Authorization header:
```
Authorization: Bearer <access_token>
```

---

## Auth Endpoints

### Register User
**POST** `/auth/register`

Register a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",      // Optional (email OR phone required)
  "phone": "+1234567890",            // Optional (email OR phone required)
  "password": "Password123!",        // Required, min 8 characters
  "firstName": "John",               // Required
  "lastName": "Doe",                 // Required
  "roleName": "Student"              // Optional, defaults to "Student"
}
```

**Response (201):**
```json
{
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "Student",
    "dashboardRoute": "/dashboard/student",
    "profileImage": null
  },
  "accessToken": "jwt_access_token",
  "refreshToken": "jwt_refresh_token"
}
```

---

### Login
**POST** `/auth/login`

Authenticate user and receive tokens.

**Request Body:**
```json
{
  "email": "user@example.com",      // Optional (email OR phone required)
  "phone": "+1234567890",            // Optional (email OR phone required)
  "password": "Password123!"         // Required
}
```

**Response (200):**
```json
{
  "user": {
    "id": "user_id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "Student",
    "dashboardRoute": "/dashboard/student",
    "profileImage": "/uploads/image.jpg"
  },
  "accessToken": "jwt_access_token",
  "refreshToken": "jwt_refresh_token"
}
```

---

### Refresh Token
**POST** `/auth/refresh`

Get a new access token using a refresh token.

**Request Body:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Response (200):**
```json
{
  "accessToken": "new_jwt_access_token"
}
```

---

### Get Profile
**GET** `/auth/profile`

Get current user's profile information.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "user": {
    "userId": "user_id",
    "email": "user@example.com",
    "role": "Student",
    "roleId": "role_id",
    "permissions": ["user:read", "course:read"]
  }
}
```

---

### Logout
**POST** `/auth/logout`

Logout user and invalidate refresh token.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Response (200):**
```json
{
  "message": "Logged out successfully"
}
```

---

## Role Endpoints

### Get Dashboard Metadata
**GET** `/roles/dashboard-metadata`

Get dashboard routes for all roles (public endpoint).

**Response (200):**
```json
{
  "dashboardMetadata": {
    "Student": "/dashboard/student",
    "Teacher": "/dashboard/teacher",
    "Staff": "/dashboard/staff",
    "Coordinator": "/dashboard/coordinator",
    "Admin": "/dashboard/admin"
  }
}
```

---

### Get All Roles
**GET** `/roles`

Get all roles with their permissions (authenticated endpoint).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "roles": [
    {
      "_id": "role_id",
      "name": "Student",
      "description": "Student role with access to view courses and grades",
      "dashboardRoute": "/dashboard/student",
      "permissions": [
        {
          "_id": "permission_id",
          "name": "user:read",
          "description": "View users",
          "resource": "user",
          "action": "read"
        }
      ]
    }
  ]
}
```

---

### Get Role by ID
**GET** `/roles/:id`

Get a specific role by ID.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "role": {
    "_id": "role_id",
    "name": "Student",
    "description": "Student role",
    "dashboardRoute": "/dashboard/student",
    "permissions": [...]
  }
}
```

---

## User Management Endpoints

**Note:** These endpoints require Admin or Coordinator role.

### Get All Users
**GET** `/users`

Get all users with optional filters.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Query Parameters:**
- `role` (optional): Filter by role name
- `isActive` (optional): Filter by active status (true/false)

**Response (200):**
```json
{
  "users": [
    {
      "_id": "user_id",
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": {
        "name": "Student",
        "dashboardRoute": "/dashboard/student"
      },
      "profileImage": "/uploads/image.jpg",
      "qrCodeData": "data:image/png;base64,...",
      "isActive": true,
      "mfaEnabled": false,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

### Get User by ID
**GET** `/users/:id`

Get a specific user by ID.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "user": {
    "_id": "user_id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": {...},
    "profileImage": "/uploads/image.jpg",
    "qrCodeData": "data:image/png;base64,...",
    "isActive": true
  }
}
```

---

### Create User
**POST** `/users`

Create a new user (Admin/Coordinator only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "phone": "+1234567890",
  "password": "Password123!",
  "firstName": "Jane",
  "lastName": "Smith",
  "roleName": "Teacher"
}
```

**Response (201):**
```json
{
  "user": {
    "_id": "user_id",
    "email": "newuser@example.com",
    "firstName": "Jane",
    "lastName": "Smith",
    "role": {...},
    "qrCodeData": "data:image/png;base64,...",
    "isActive": true
  }
}
```

---

### Update User
**PUT** `/users/:id`

Update user information (Admin/Coordinator only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "email": "updated@example.com",
  "firstName": "Updated",
  "lastName": "Name",
  "roleName": "Coordinator",
  "isActive": true,
  "mfaEnabled": false
}
```

**Response (200):**
```json
{
  "user": {...}
}
```

---

### Delete User
**DELETE** `/users/:id`

Delete a user (Admin/Coordinator only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "message": "User deleted successfully"
}
```

---

### Upload Profile Image
**POST** `/users/:id/profile-image`

Upload a profile image for a user.

**Headers:**
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Form Data:**
- `profileImage`: Image file (JPEG, PNG, GIF, max 5MB)

**Response (200):**
```json
{
  "user": {...},
  "imagePath": "/uploads/profile-1234567890.jpg"
}
```

---

### Regenerate QR Code
**POST** `/users/:id/qrcode`

Regenerate QR code for a user.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response (200):**
```json
{
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA..."
}
```

---

## Roles and Permissions

### Available Roles:
- **Student**: Basic access to view courses and grades
- **Teacher**: Can manage courses, grades, and attendance
- **Staff**: Can view users and courses
- **Coordinator**: Extended management capabilities
- **Admin**: Full system access

### Default Permissions:

#### Student
- user:read
- course:read
- attendance:read
- grade:read

#### Teacher
- user:read
- course:read, course:update
- attendance:create, attendance:read, attendance:update
- grade:create, grade:read, grade:update

#### Staff
- user:read
- course:read
- attendance:read
- grade:read

#### Coordinator
- user:create, user:read, user:update
- role:read
- course:create, course:read, course:update, course:delete
- attendance:create, attendance:read, attendance:update
- grade:create, grade:read, grade:update

#### Admin
- All permissions including user:manage and role:manage

---

## Error Responses

All error responses follow this format:

```json
{
  "error": "Error message description"
}
```

**Common Status Codes:**
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid/missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## MFA Hooks

The system includes hooks for Multi-Factor Authentication (MFA):
- `mfaEnabled` field on user model
- `mfaSecret` field for storing MFA secret keys
- These can be extended for face recognition or other MFA methods

---

## Session Management

- Access tokens expire in 15 minutes (configurable)
- Refresh tokens expire in 7 days (configurable)
- Refresh tokens are stored in the database and can be invalidated
- Multiple sessions supported (multiple refresh tokens per user)

---

## Development Setup

1. Install dependencies:
```bash
cd backend
npm install
```

2. Configure environment:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Seed the database:
```bash
npm run seed
```

4. Run development server:
```bash
npm run dev
```

5. Run tests:
```bash
npm test
```
