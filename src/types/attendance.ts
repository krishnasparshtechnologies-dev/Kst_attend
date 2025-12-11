export type UserRole = 'student' | 'teacher' | 'staff' | 'coordinator' | 'admin';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave' | 'half-day';
export type ShiftPeriod = 'morning' | 'afternoon' | 'evening' | 'full-day';
export type BreakType = 'lunch' | 'tea' | 'prayer' | 'custom';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  instituteId: string;
  parentEmail?: string;
  departmentId?: string;
  designation?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudentAttendance {
  id: string;
  studentId: string;
  date: Date;
  status: AttendanceStatus;
  subject?: string;
  lectureId?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeacherAttendance {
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

export interface StaffAttendance {
  id: string;
  staffId: string;
  date: Date;
  shift: ShiftPeriod;
  checkInTime: Date;
  checkOutTime?: Date;
  breaks: Break[];
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Break {
  id: string;
  type: BreakType;
  startTime: Date;
  endTime: Date;
  duration: number;
}

export interface CoordinatorApproval {
  id: string;
  coordinatorId: string;
  targetId: string;
  targetType: 'student' | 'teacher' | 'staff';
  date: Date;
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttendanceNotification {
  id: string;
  recipientId: string;
  recipientEmail: string;
  type: 'late_arrival' | 'absence' | 'low_attendance' | 'reminder';
  subjectId: string;
  subject: string;
  date: Date;
  message: string;
  channel: ('email' | 'sms' | 'push')[];
  sent: boolean;
  sentAt?: Date;
  createdAt: Date;
}

export interface AttendanceAnalytics {
  id: string;
  userId: string;
  role: UserRole;
  period: 'daily' | 'weekly' | 'monthly';
  startDate: Date;
  endDate: Date;
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  halfDays: number;
  attendancePercentage: number;
  latePercentage: number;
  subjectWise?: SubjectAnalytics[];
  createdAt: Date;
}

export interface SubjectAnalytics {
  subjectId: string;
  subjectName: string;
  totalClasses: number;
  attendedClasses: number;
  attendancePercentage: number;
}

export interface DashboardData {
  realTimePresence: {
    total: number;
    present: number;
    absent: number;
    late: number;
  };
  trends: Array<{
    date: string;
    attendance: number;
  }>;
  roleBreakdown: Record<UserRole, {
    total: number;
    present: number;
    absent: number;
  }>;
}

export interface ExportData {
  id: string;
  generatedAt: Date;
  type: 'pdf' | 'excel';
  period: 'daily' | 'weekly' | 'monthly';
  data: AttendanceAnalytics[];
  instituteId: string;
  filename: string;
}

export interface Institute {
  id: string;
  name: string;
  logo?: string;
  address?: string;
  phone?: string;
  email?: string;
  branding?: {
    primaryColor: string;
    secondaryColor: string;
    logoUrl?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}
