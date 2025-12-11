import {
  StudentAttendance,
  AttendanceAnalytics,
  UserRole,
  SubjectAnalytics,
} from '@/types/attendance';
import { store } from '@/db/store';

export class AttendanceCalculationService {
  calculateAttendancePercentage(
    presentDays: number,
    totalDays: number
  ): number {
    if (totalDays === 0) return 0;
    return Math.round((presentDays / totalDays) * 100);
  }

  calculateLatePercentage(lateDays: number, totalDays: number): number {
    if (totalDays === 0) return 0;
    return Math.round((lateDays / totalDays) * 100);
  }

  isLowAttendance(percentage: number, threshold: number = 75): boolean {
    return percentage < threshold;
  }

  getStudentAnalytics(
    studentId: string,
    startDate: Date,
    endDate: Date,
    period: 'daily' | 'weekly' | 'monthly' = 'daily'
  ): AttendanceAnalytics {
    const records = store.getStudentAttendanceRange(
      studentId,
      startDate,
      endDate
    );

    let totalDays = 0;
    let presentDays = 0;
    let absentDays = 0;
    let lateDays = 0;
    let leaveDays = 0;
    let halfDays = 0;
    const subjectMap = new Map<string, SubjectAnalytics>();

    records.forEach((record: StudentAttendance) => {
      totalDays++;

      switch (record.status) {
        case 'present':
          presentDays++;
          break;
        case 'absent':
          absentDays++;
          break;
        case 'late':
          lateDays++;
          presentDays++;
          break;
        case 'leave':
          leaveDays++;
          break;
        case 'half-day':
          halfDays++;
          presentDays += 0.5;
          break;
      }

      if (record.subject) {
        const existing = subjectMap.get(record.subject) || {
          subjectId: record.subject,
          subjectName: record.subject,
          totalClasses: 0,
          attendedClasses: 0,
          attendancePercentage: 0,
        };

        existing.totalClasses++;
        if (
          record.status === 'present' ||
          record.status === 'late' ||
          record.status === 'half-day'
        ) {
          existing.attendedClasses +=
            record.status === 'half-day' ? 0.5 : 1;
        }
        existing.attendancePercentage = this.calculateAttendancePercentage(
          existing.attendedClasses,
          existing.totalClasses
        );

        subjectMap.set(record.subject, existing);
      }
    });

    const attendancePercentage = this.calculateAttendancePercentage(
      presentDays,
      totalDays
    );
    const latePercentage = this.calculateLatePercentage(lateDays, totalDays);

    return {
      id: `analytics-${studentId}-${Date.now()}`,
      userId: studentId,
      role: 'student' as UserRole,
      period,
      startDate,
      endDate,
      totalDays,
      presentDays: Math.round(presentDays),
      absentDays,
      lateDays,
      leaveDays,
      halfDays,
      attendancePercentage,
      latePercentage,
      subjectWise: Array.from(subjectMap.values()),
      createdAt: new Date(),
    };
  }

  getTeacherAnalytics(
    teacherId: string,
    startDate: Date,
    endDate: Date
  ): AttendanceAnalytics {
    const records = store.getTeacherAttendanceRange(
      teacherId,
      startDate,
      endDate
    );

    let totalDays = 0;
    let presentDays = 0;

    records.forEach(() => {
      totalDays++;
      presentDays++;
    });

    const attendancePercentage = this.calculateAttendancePercentage(
      presentDays,
      totalDays
    );

    return {
      id: `analytics-${teacherId}-${Date.now()}`,
      userId: teacherId,
      role: 'teacher' as UserRole,
      period: 'daily',
      startDate,
      endDate,
      totalDays,
      presentDays,
      absentDays: totalDays - presentDays,
      lateDays: 0,
      leaveDays: 0,
      halfDays: 0,
      attendancePercentage,
      latePercentage: 0,
      createdAt: new Date(),
    };
  }

  getStaffAnalytics(
    staffId: string,
    startDate: Date,
    endDate: Date
  ): AttendanceAnalytics {
    const records = store.getStaffAttendanceRange(staffId, startDate, endDate);

    let totalDays = 0;
    let presentDays = 0;

    records.forEach((record) => {
      totalDays++;
      if (record.checkInTime) {
        presentDays++;
      }
    });

    const attendancePercentage = this.calculateAttendancePercentage(
      presentDays,
      totalDays
    );

    return {
      id: `analytics-${staffId}-${Date.now()}`,
      userId: staffId,
      role: 'staff' as UserRole,
      period: 'daily',
      startDate,
      endDate,
      totalDays,
      presentDays,
      absentDays: totalDays - presentDays,
      lateDays: 0,
      leaveDays: 0,
      halfDays: 0,
      attendancePercentage,
      latePercentage: 0,
      createdAt: new Date(),
    };
  }

  calculateSalary(
    baseSalary: number,
    presentDays: number,
    totalDays: number,
    breakDuration: number = 0
  ): number {
    const dailyRate = baseSalary / totalDays;
    const attendanceSalary = dailyRate * presentDays;

    const breakDays = breakDuration / (8 * 60);
    const salaryDeduction = dailyRate * breakDays;

    return Math.round(attendanceSalary - salaryDeduction);
  }
}

export const attendanceCalculationService =
  new AttendanceCalculationService();
