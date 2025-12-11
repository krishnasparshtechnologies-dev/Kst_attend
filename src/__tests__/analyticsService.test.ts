import { analyticsService } from '@/services/analyticsService';
import { store } from '@/db/store';
import { User, StudentAttendance, TeacherAttendance } from '@/types/attendance';
import { v4 as uuidv4 } from 'uuid';

describe('AnalyticsService', () => {
  const instituteId = 'inst-001';

  beforeEach(() => {
    store.clear();
  });

  describe('getDashboardData', () => {
    it('should return dashboard data with correct metrics', () => {
      const students: User[] = [
        {
          id: 'student-001',
          name: 'John Doe',
          email: 'john@student.edu',
          role: 'student',
          instituteId,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'student-002',
          name: 'Jane Smith',
          email: 'jane@student.edu',
          role: 'student',
          instituteId,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      students.forEach((user) => store.saveUser(user));

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      store.saveStudentAttendance({
        id: uuidv4(),
        studentId: 'student-001',
        date: today,
        status: 'present',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      store.saveStudentAttendance({
        id: uuidv4(),
        studentId: 'student-002',
        date: today,
        status: 'absent',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const data = analyticsService.getDashboardData(instituteId);

      expect(data.realTimePresence.total).toBe(2);
      expect(data.realTimePresence.present).toBe(1);
      expect(data.realTimePresence.absent).toBe(1);
      expect(data.trends).toBeDefined();
      expect(data.roleBreakdown).toBeDefined();
      expect(data.roleBreakdown.student.total).toBe(2);
    });

    it('should count late arrivals in dashboard', () => {
      const student: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      store.saveStudentAttendance({
        id: uuidv4(),
        studentId: 'student-001',
        date: today,
        status: 'late',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const data = analyticsService.getDashboardData(instituteId);

      expect(data.realTimePresence.late).toBe(1);
      expect(data.realTimePresence.present).toBe(1);
    });
  });

  describe('getWeeklyReport', () => {
    it('should return weekly attendance report', () => {
      const student: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);

        store.saveStudentAttendance({
          id: uuidv4(),
          studentId: 'student-001',
          date,
          status: i === 0 ? 'absent' : 'present',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const report = analyticsService.getWeeklyReport('student-001', instituteId);

      expect(report).toBeDefined();
      expect(report?.period).toBe('weekly');
      expect(report?.presentDays).toBeGreaterThan(0);
    });
  });

  describe('getMonthlyReport', () => {
    it('should return monthly attendance report', () => {
      const student: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      const report = analyticsService.getMonthlyReport(
        'student-001',
        instituteId
      );

      expect(report).toBeDefined();
      expect(report?.period).toBe('monthly');
    });
  });

  describe('getDailyReport', () => {
    it('should return daily attendance report', () => {
      const student: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      store.saveStudentAttendance({
        id: uuidv4(),
        studentId: 'student-001',
        date: today,
        status: 'present',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const report = analyticsService.getDailyReport(
        'student-001',
        instituteId
      );

      expect(report).toBeDefined();
      expect(report?.period).toBe('daily');
      expect(report?.presentDays).toBe(1);
    });
  });

  describe('getCustomPeriodReport', () => {
    it('should return report for custom date range', () => {
      const student: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      for (let i = 1; i <= 20; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        store.saveStudentAttendance({
          id: uuidv4(),
          studentId: 'student-001',
          date,
          status: i % 5 === 0 ? 'absent' : 'present',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const report = analyticsService.getCustomPeriodReport(
        'student-001',
        instituteId,
        startDate,
        endDate
      );

      expect(report).toBeDefined();
      expect(report?.startDate).toEqual(startDate);
      expect(report?.endDate).toEqual(endDate);
      expect(report?.totalDays).toBe(20);
    });
  });
});
