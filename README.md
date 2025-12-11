# Attendance Insights

A comprehensive attendance management system with role-specific schemas, advanced analytics, automated notifications, and export capabilities.

## Features

### Core Attendance Management
- **Student Attendance**: Daily/subject-based tracking, late arrivals, parent notifications
- **Teacher Attendance**: Check-in/check-out, lecture logs, timetable linkage
- **Staff Attendance**: Shift management, break tracking, salary calculations
- **Coordinator Approvals**: Workflow-based approval system for exceptions

### Analytics & Reporting
- **Real-time Dashboard**: Live attendance status, presence distribution by role
- **Attendance Trends**: 7-day visual trends with percentage tracking
- **Role-based Analytics**: Customized analytics for each user role
- **Period Reports**: Daily, weekly, and monthly attendance reports
- **Custom Date Filters**: Generate reports for any date range
- **Subject-wise Analytics**: Track student attendance by subject

### Export & Reporting
- **PDF Export**: Professionally formatted reports with institute branding
- **Excel Export**: Data-friendly spreadsheet exports with all metrics
- **Scheduled Exports**: Automated email dispatch to management
- **Customizable Branding**: Institute logos and color schemes

### Notifications
- **Late Arrival Alerts**: Real-time notifications when students arrive late
- **Absence Notifications**: Parent/guardian notifications for absences
- **Low Attendance Alerts**: Proactive alerts when attendance drops below threshold
- **Reminder System**: Scheduled reminders for pending actions
- **Multi-channel Delivery**: Email, SMS, and push notifications

### User Interface
- **Responsive Dashboard**: Works on desktop, tablet, and mobile
- **Light/Dark Mode**: User preference support with theme persistence
- **Themed Components**: Institute-branded UI with customizable colors
- **Analytics Visualizations**: Charts and graphs with Recharts

## Architecture

### Backend Stack
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: In-memory store (easily swappable with PostgreSQL, MongoDB, etc.)
- **Exports**: PDF generation with pdfkit, Excel with exceljs
- **Scheduling**: node-cron for scheduled tasks
- **Email**: nodemailer for email delivery

### Frontend Stack
- **Framework**: React 18
- **Styling**: Tailwind CSS
- **Charts**: Recharts for data visualization
- **Language**: TypeScript for type safety

## Installation

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run development server
npm run dev

# Run tests
npm test

# Run tests with coverage
npm test:coverage
```

## API Endpoints

### Attendance Endpoints

#### Student Attendance
- `POST /api/attendance/student/:studentId` - Record attendance
- `GET /api/attendance/student/:studentId` - Get attendance records

#### Teacher Attendance
- `POST /api/attendance/teacher/:teacherId/checkin` - Check in
- `POST /api/attendance/teacher/:teacherId/checkout` - Check out
- `GET /api/attendance/teacher/:teacherId` - Get attendance records

#### Staff Attendance
- `POST /api/attendance/staff/:staffId/checkin` - Check in
- `POST /api/attendance/staff/:staffId/checkout` - Check out
- `GET /api/attendance/staff/:staffId` - Get attendance records

### Analytics Endpoints

- `GET /api/analytics/dashboard/:instituteId` - Dashboard data
- `GET /api/analytics/daily/:userId/:instituteId` - Daily report
- `GET /api/analytics/weekly/:userId/:instituteId` - Weekly report
- `GET /api/analytics/monthly/:userId/:instituteId` - Monthly report
- `GET /api/analytics/custom/:userId/:instituteId?startDate=&endDate=` - Custom period
- `POST /api/analytics/check-low-attendance/:userId/:instituteId` - Check and alert

### Export Endpoints

- `POST /api/exports/pdf` - Generate PDF report
- `POST /api/exports/excel` - Generate Excel report

### Approval Endpoints

- `POST /api/approvals` - Create approval request
- `GET /api/approvals/pending` - Get pending approvals
- `GET /api/approvals/coordinator/:coordinatorId` - Get coordinator's approvals
- `POST /api/approvals/:approvalId/approve` - Approve request
- `POST /api/approvals/:approvalId/reject` - Reject request
- `POST /api/approvals/bulk/approve` - Bulk approve requests

### Seed Endpoint

- `POST /api/seed` - Create sample data for testing

## Data Models

### User
```typescript
interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'student' | 'teacher' | 'staff' | 'coordinator' | 'admin';
  instituteId: string;
  parentEmail?: string;
  departmentId?: string;
  designation?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Student Attendance
```typescript
interface StudentAttendance {
  id: string;
  studentId: string;
  date: Date;
  status: 'present' | 'absent' | 'late' | 'leave' | 'half-day';
  subject?: string;
  lectureId?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Teacher Attendance
```typescript
interface TeacherAttendance {
  id: string;
  teacherId: string;
  date: Date;
  checkInTime: Date;
  checkOutTime?: Date;
  lectureIds: string[];
  timetableLinked: boolean;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Staff Attendance
```typescript
interface StaffAttendance {
  id: string;
  staffId: string;
  date: Date;
  shift: 'morning' | 'afternoon' | 'evening' | 'full-day';
  checkInTime: Date;
  checkOutTime?: Date;
  breaks: Break[];
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

## Testing

The project includes comprehensive unit tests for:
- Attendance calculation logic
- Analytics service operations
- Approval workflow management
- Notification dispatching

Run tests with:
```bash
npm test
```

View coverage report:
```bash
npm run test:coverage
```

## Key Services

### AttendanceCalculationService
Handles all attendance metrics and calculations:
- Attendance percentage calculation
- Late percentage tracking
- Low attendance detection
- Subject-wise analytics
- Salary calculations for staff

### AnalyticsService
Provides analytics and reporting:
- Dashboard data generation
- Period-based reports
- Real-time presence tracking
- Trend analysis

### NotificationService
Manages all notification workflows:
- Late arrival alerts
- Absence notifications
- Low attendance warnings
- Reminder scheduling
- Multi-channel dispatch

### ApprovalService
Coordinates approval workflows:
- Request creation
- Approval/rejection logic
- Bulk operations

### ExportService
Generates reports:
- PDF export with branding
- Excel export with formatting
- File generation and delivery

## Sample Data

The `/api/seed` endpoint creates:
- 1 institute
- 3 students with parent emails
- 2 teachers with departments
- 1 staff member
- 1 coordinator

## Frontend Components

- **Dashboard**: Real-time attendance overview with trends
- **AttendanceReport**: Detailed period-based reports
- **ExportComponent**: PDF/Excel generation interface
- **AnalyticsCard**: Reusable metric display cards
- **TrendChart**: Interactive line charts with Recharts

## Configuration

Environment variables:
```
PORT=3000
NODE_ENV=development
```

## Roadmap

- [ ] Database integration (PostgreSQL/MongoDB)
- [ ] Authentication & authorization
- [ ] Advanced filtering and search
- [ ] Scheduled email reports
- [ ] SMS gateway integration
- [ ] Push notification integration
- [ ] Mobile app (React Native)
- [ ] API rate limiting
- [ ] Audit logging

## Testing Coverage

- ✅ Attendance calculations with various status types
- ✅ Analytics generation for all user roles
- ✅ Approval workflow management
- ✅ Notification creation and dispatch
- ✅ Export generation (PDF/Excel)
- ✅ Dashboard data generation

## Contributing

1. Follow the existing code structure and patterns
2. Write tests for new features
3. Maintain TypeScript strict mode compliance
4. Use descriptive commit messages

## License

MIT

## Support

For issues and questions, please create an issue in the repository.
