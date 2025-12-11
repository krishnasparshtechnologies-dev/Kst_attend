# Auth RBAC System

A full-stack authentication and role-based access control (RBAC) system with JWT authentication, multi-factor authentication hooks, and role-based dashboard routing.

## Features

### Backend
- ✅ User, Role, and Permission schemas
- ✅ Secure password hashing with Argon2
- ✅ JWT access and refresh token authentication
- ✅ Email and phone number authentication
- ✅ Role-based access control middleware
- ✅ MFA hooks for future face recognition integration
- ✅ Session management with refresh token rotation
- ✅ Admin CRUD endpoints for user management
- ✅ Profile image upload support
- ✅ QR code ID generation for users
- ✅ Dashboard routing metadata API
- ✅ Comprehensive test coverage

### Frontend
- ✅ Login screen with email/phone support
- ✅ User registration
- ✅ Role-based dashboard routing
- ✅ Protected routes with authentication
- ✅ Automatic token refresh
- ✅ Skeleton dashboard screens for all roles

### Roles
- **Student**: View courses, grades, and attendance
- **Teacher**: Manage courses, grades, and attendance
- **Staff**: View users and courses
- **Coordinator**: Extended management capabilities
- **Admin**: Full system access

## Tech Stack

### Backend
- Node.js + Express.js
- TypeScript
- MongoDB + Mongoose
- Argon2 (password hashing)
- JWT (authentication)
- Multer (file uploads)
- QRCode (ID generation)
- Jest + Supertest (testing)

### Frontend
- React 18
- TypeScript
- React Router v6
- Axios
- Vite

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or cloud instance)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd auth-rbac
```

2. **Backend Setup**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets
```

3. **Seed the Database**
```bash
npm run seed
```

This will create:
- Permissions for various resources
- 5 roles (Student, Teacher, Staff, Coordinator, Admin)
- Sample users for each role

4. **Start Backend**
```bash
npm run dev
```

Backend runs on http://localhost:5000

5. **Frontend Setup** (in a new terminal)
```bash
cd frontend
npm install
```

6. **Start Frontend**
```bash
npm run dev
```

Frontend runs on http://localhost:3000

## Default Users

After seeding the database, you can login with these accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@example.com | Admin123! |
| Coordinator | coordinator@example.com | Coord123! |
| Teacher | teacher@example.com | Teacher123! |
| Staff | staff@example.com | Staff123! |
| Student | student@example.com | Student123! |
| Student (phone) | +1234567890 | Phone123! |

## API Documentation

See [backend/API.md](backend/API.md) for complete API documentation.

### Key Endpoints

**Authentication**
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/profile` - Get user profile

**Roles**
- `GET /api/roles/dashboard-metadata` - Get dashboard routes (public)
- `GET /api/roles` - Get all roles (authenticated)
- `GET /api/roles/:id` - Get specific role

**User Management** (Admin/Coordinator only)
- `GET /api/users` - Get all users
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user
- `POST /api/users/:id/profile-image` - Upload profile image
- `POST /api/users/:id/qrcode` - Regenerate QR code

## Testing

### Backend Tests
```bash
cd backend
npm test
```

Test coverage includes:
- Authentication flows (register, login, logout, refresh)
- Role-based access control
- User management operations
- Dashboard routing metadata
- QR code generation
- Profile image uploads

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── controllers/    # Request handlers
│   │   ├── middleware/     # Auth, RBAC, upload middleware
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── utils/          # Utilities (JWT, password, QR)
│   │   ├── seed/           # Database seeding
│   │   └── server.ts       # Express app
│   ├── tests/              # Test files
│   └── API.md              # API documentation
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── contexts/       # React contexts
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── types/          # TypeScript types
│   │   └── App.tsx         # Main app component
│   └── index.html
│
└── README.md
```

## Security Features

- **Password Hashing**: Argon2 with secure parameters
- **JWT Tokens**: Separate access and refresh tokens
- **Token Expiry**: Short-lived access tokens (15 min), longer refresh tokens (7 days)
- **Token Rotation**: Refresh tokens stored in DB and can be revoked
- **CORS**: Configured for cross-origin requests
- **Input Validation**: Express-validator for request validation
- **File Upload**: Restricted to images with size limits
- **Role-Based Access**: Middleware enforces permissions

## MFA Hooks

The system includes hooks for Multi-Factor Authentication:
- `mfaEnabled` flag on user model
- `mfaSecret` field for storing MFA secrets
- Can be extended for face recognition, TOTP, SMS, etc.

## Future Enhancements

- [ ] Implement face recognition MFA
- [ ] Add email verification
- [ ] Add password reset functionality
- [ ] Implement permission-based access (in addition to roles)
- [ ] Add audit logging
- [ ] Add rate limiting
- [ ] Implement password policies
- [ ] Add two-factor authentication (TOTP)
- [ ] Add user profile editing
- [ ] Implement real course, grade, and attendance management

## Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb://localhost:27017/auth-rbac

JWT_ACCESS_SECRET=your-access-secret-key-change-in-production
JWT_REFRESH_SECRET=your-refresh-secret-key-change-in-production
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d

UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## License

MIT

## Support

For issues and questions, please open an issue on GitHub.
