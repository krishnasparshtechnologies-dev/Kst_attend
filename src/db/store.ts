import {
  StudentAttendance,
  TeacherAttendance,
  StaffAttendance,
  CoordinatorApproval,
  AttendanceNotification,
  AttendanceAnalytics,
  User,
  Institute,
} from '@/types/attendance';

class Store {
  private studentAttendance: Map<string, StudentAttendance> = new Map();
  private teacherAttendance: Map<string, TeacherAttendance> = new Map();
  private staffAttendance: Map<string, StaffAttendance> = new Map();
  private approvals: Map<string, CoordinatorApproval> = new Map();
  private notifications: Map<string, AttendanceNotification> = new Map();
  private analytics: Map<string, AttendanceAnalytics> = new Map();
  private users: Map<string, User> = new Map();
  private institutes: Map<string, Institute> = new Map();

  // Student Attendance Methods
  saveStudentAttendance(record: StudentAttendance): void {
    this.studentAttendance.set(record.id, record);
  }

  getStudentAttendance(id: string): StudentAttendance | undefined {
    return this.studentAttendance.get(id);
  }

  getStudentAttendanceByDate(
    studentId: string,
    date: Date
  ): StudentAttendance | undefined {
    return Array.from(this.studentAttendance.values()).find(
      (record) =>
        record.studentId === studentId &&
        new Date(record.date).toDateString() === date.toDateString()
    );
  }

  getStudentAttendanceRange(
    studentId: string,
    startDate: Date,
    endDate: Date
  ): StudentAttendance[] {
    return Array.from(this.studentAttendance.values()).filter(
      (record) =>
        record.studentId === studentId &&
        new Date(record.date) >= startDate &&
        new Date(record.date) <= endDate
    );
  }

  // Teacher Attendance Methods
  saveTeacherAttendance(record: TeacherAttendance): void {
    this.teacherAttendance.set(record.id, record);
  }

  getTeacherAttendance(id: string): TeacherAttendance | undefined {
    return this.teacherAttendance.get(id);
  }

  getTeacherAttendanceByDate(
    teacherId: string,
    date: Date
  ): TeacherAttendance | undefined {
    return Array.from(this.teacherAttendance.values()).find(
      (record) =>
        record.teacherId === teacherId &&
        new Date(record.date).toDateString() === date.toDateString()
    );
  }

  getTeacherAttendanceRange(
    teacherId: string,
    startDate: Date,
    endDate: Date
  ): TeacherAttendance[] {
    return Array.from(this.teacherAttendance.values()).filter(
      (record) =>
        record.teacherId === teacherId &&
        new Date(record.date) >= startDate &&
        new Date(record.date) <= endDate
    );
  }

  // Staff Attendance Methods
  saveStaffAttendance(record: StaffAttendance): void {
    this.staffAttendance.set(record.id, record);
  }

  getStaffAttendance(id: string): StaffAttendance | undefined {
    return this.staffAttendance.get(id);
  }

  getStaffAttendanceByDate(
    staffId: string,
    date: Date
  ): StaffAttendance | undefined {
    return Array.from(this.staffAttendance.values()).find(
      (record) =>
        record.staffId === staffId &&
        new Date(record.date).toDateString() === date.toDateString()
    );
  }

  getStaffAttendanceRange(
    staffId: string,
    startDate: Date,
    endDate: Date
  ): StaffAttendance[] {
    return Array.from(this.staffAttendance.values()).filter(
      (record) =>
        record.staffId === staffId &&
        new Date(record.date) >= startDate &&
        new Date(record.date) <= endDate
    );
  }

  // Approval Methods
  saveApproval(approval: CoordinatorApproval): void {
    this.approvals.set(approval.id, approval);
  }

  getApproval(id: string): CoordinatorApproval | undefined {
    return this.approvals.get(id);
  }

  getApprovalsByCoordinator(coordinatorId: string): CoordinatorApproval[] {
    return Array.from(this.approvals.values()).filter(
      (a) => a.coordinatorId === coordinatorId
    );
  }

  getPendingApprovals(): CoordinatorApproval[] {
    return Array.from(this.approvals.values()).filter(
      (a) => a.status === 'pending'
    );
  }

  // Notification Methods
  saveNotification(notification: AttendanceNotification): void {
    this.notifications.set(notification.id, notification);
  }

  getNotification(id: string): AttendanceNotification | undefined {
    return this.notifications.get(id);
  }

  getNotificationsByRecipient(recipientId: string): AttendanceNotification[] {
    return Array.from(this.notifications.values()).filter(
      (n) => n.recipientId === recipientId
    );
  }

  getUnsentNotifications(): AttendanceNotification[] {
    return Array.from(this.notifications.values()).filter((n) => !n.sent);
  }

  // Analytics Methods
  saveAnalytics(analytics: AttendanceAnalytics): void {
    this.analytics.set(analytics.id, analytics);
  }

  getAnalytics(id: string): AttendanceAnalytics | undefined {
    return this.analytics.get(id);
  }

  getAnalyticsByUser(userId: string): AttendanceAnalytics[] {
    return Array.from(this.analytics.values()).filter(
      (a) => a.userId === userId
    );
  }

  // User Methods
  saveUser(user: User): void {
    this.users.set(user.id, user);
  }

  getUser(id: string): User | undefined {
    return this.users.get(id);
  }

  getUsersByRole(role: string): User[] {
    return Array.from(this.users.values()).filter((u) => u.role === role);
  }

  getUsersByInstitute(instituteId: string): User[] {
    return Array.from(this.users.values()).filter(
      (u) => u.instituteId === instituteId
    );
  }

  // Institute Methods
  saveInstitute(institute: Institute): void {
    this.institutes.set(institute.id, institute);
  }

  getInstitute(id: string): Institute | undefined {
    return this.institutes.get(id);
  }

  getAllInstitutes(): Institute[] {
    return Array.from(this.institutes.values());
  }

  // Utility Methods
  clear(): void {
    this.studentAttendance.clear();
    this.teacherAttendance.clear();
    this.staffAttendance.clear();
    this.approvals.clear();
    this.notifications.clear();
    this.analytics.clear();
    this.users.clear();
    this.institutes.clear();
  }
}

export const store = new Store();
