import { DashboardData, AttendanceAnalytics, UserRole } from '@/types/attendance';
import { store } from '@/db/store';
import { attendanceCalculationService } from './attendanceCalculations';

export class AnalyticsService {
  getDashboardData(instituteId: string): DashboardData {
    const users = store.getUsersByInstitute(instituteId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let totalUsers = 0;
    let presentUsers = 0;
    let absentUsers = 0;
    let lateUsers = 0;

    const roleBreakdown: Record<UserRole, {
      total: number;
      present: number;
      absent: number;
    }> = {
      student: { total: 0, present: 0, absent: 0 },
      teacher: { total: 0, present: 0, absent: 0 },
      staff: { total: 0, present: 0, absent: 0 },
      coordinator: { total: 0, present: 0, absent: 0 },
      admin: { total: 0, present: 0, absent: 0 },
    };

    users.forEach((user) => {
      totalUsers++;
      roleBreakdown[user.role].total++;

      if (user.role === 'student') {
        const attendance = store.getStudentAttendanceByDate(user.id, today);
        if (attendance) {
          if (attendance.status === 'absent') {
            absentUsers++;
            roleBreakdown[user.role].absent++;
          } else {
            presentUsers++;
            roleBreakdown[user.role].present++;
            if (attendance.status === 'late') {
              lateUsers++;
            }
          }
        } else {
          absentUsers++;
          roleBreakdown[user.role].absent++;
        }
      } else if (user.role === 'teacher') {
        const attendance = store.getTeacherAttendanceByDate(user.id, today);
        if (attendance) {
          presentUsers++;
          roleBreakdown[user.role].present++;
        } else {
          absentUsers++;
          roleBreakdown[user.role].absent++;
        }
      } else if (user.role === 'staff') {
        const attendance = store.getStaffAttendanceByDate(user.id, today);
        if (attendance) {
          presentUsers++;
          roleBreakdown[user.role].present++;
        } else {
          absentUsers++;
          roleBreakdown[user.role].absent++;
        }
      }
    });

    const trends = this.generateTrends(instituteId, 7);

    return {
      realTimePresence: {
        total: totalUsers,
        present: presentUsers,
        absent: absentUsers,
        late: lateUsers,
      },
      trends,
      roleBreakdown,
    };
  }

  private generateTrends(instituteId: string, days: number): Array<{
    date: string;
    attendance: number;
  }> {
    const trends = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const users = store.getUsersByInstitute(instituteId);
      let present = 0;

      users.forEach((user) => {
        if (user.role === 'student') {
          const attendance = store.getStudentAttendanceByDate(user.id, date);
          if (attendance && attendance.status !== 'absent') {
            present++;
          }
        } else if (user.role === 'teacher') {
          const attendance = store.getTeacherAttendanceByDate(user.id, date);
          if (attendance) {
            present++;
          }
        } else if (user.role === 'staff') {
          const attendance = store.getStaffAttendanceByDate(user.id, date);
          if (attendance) {
            present++;
          }
        }
      });

      const percentage =
        users.length > 0 ? Math.round((present / users.length) * 100) : 0;

      trends.push({
        date: date.toISOString().split('T')[0],
        attendance: percentage,
      });
    }

    return trends;
  }

  getWeeklyReport(userId: string, instituteId: string): AttendanceAnalytics | null {
    const user = store.getUser(userId);
    if (!user) return null;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);

    if (user.role === 'student') {
      return attendanceCalculationService.getStudentAnalytics(
        userId,
        startDate,
        endDate,
        'weekly'
      );
    } else if (user.role === 'teacher') {
      return attendanceCalculationService.getTeacherAnalytics(
        userId,
        startDate,
        endDate
      );
    } else if (user.role === 'staff') {
      return attendanceCalculationService.getStaffAnalytics(
        userId,
        startDate,
        endDate
      );
    }

    return null;
  }

  getMonthlyReport(userId: string, instituteId: string): AttendanceAnalytics | null {
    const user = store.getUser(userId);
    if (!user) return null;

    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);

    if (user.role === 'student') {
      return attendanceCalculationService.getStudentAnalytics(
        userId,
        startDate,
        endDate,
        'monthly'
      );
    } else if (user.role === 'teacher') {
      return attendanceCalculationService.getTeacherAnalytics(
        userId,
        startDate,
        endDate
      );
    } else if (user.role === 'staff') {
      return attendanceCalculationService.getStaffAnalytics(
        userId,
        startDate,
        endDate
      );
    }

    return null;
  }

  getDailyReport(userId: string, instituteId: string): AttendanceAnalytics | null {
    const user = store.getUser(userId);
    if (!user) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (user.role === 'student') {
      return attendanceCalculationService.getStudentAnalytics(
        userId,
        today,
        tomorrow,
        'daily'
      );
    } else if (user.role === 'teacher') {
      return attendanceCalculationService.getTeacherAnalytics(
        userId,
        today,
        tomorrow
      );
    } else if (user.role === 'staff') {
      return attendanceCalculationService.getStaffAnalytics(
        userId,
        today,
        tomorrow
      );
    }

    return null;
  }

  getCustomPeriodReport(
    userId: string,
    instituteId: string,
    startDate: Date,
    endDate: Date
  ): AttendanceAnalytics | null {
    const user = store.getUser(userId);
    if (!user) return null;

    if (user.role === 'student') {
      return attendanceCalculationService.getStudentAnalytics(
        userId,
        startDate,
        endDate
      );
    } else if (user.role === 'teacher') {
      return attendanceCalculationService.getTeacherAnalytics(
        userId,
        startDate,
        endDate
      );
    } else if (user.role === 'staff') {
      return attendanceCalculationService.getStaffAnalytics(
        userId,
        startDate,
        endDate
      );
    }

    return null;
  }
}

export const analyticsService = new AnalyticsService();
