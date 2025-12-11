import { attendanceCalculationService } from '@/services/attendanceCalculations';
import { store } from '@/db/store';
import { StudentAttendance } from '@/types/attendance';
import { v4 as uuidv4 } from 'uuid';

describe('AttendanceCalculationService', () => {
  beforeEach(() => {
    store.clear();
  });

  describe('calculateAttendancePercentage', () => {
    it('should calculate correct attendance percentage', () => {
      const result = attendanceCalculationService.calculateAttendancePercentage(
        20,
        25
      );
      expect(result).toBe(80);
    });

    it('should return 0 when total days is 0', () => {
      const result = attendanceCalculationService.calculateAttendancePercentage(
        5,
        0
      );
      expect(result).toBe(0);
    });

    it('should return 100 when all days present', () => {
      const result = attendanceCalculationService.calculateAttendancePercentage(
        25,
        25
      );
      expect(result).toBe(100);
    });
  });

  describe('calculateLatePercentage', () => {
    it('should calculate correct late percentage', () => {
      const result = attendanceCalculationService.calculateLatePercentage(5, 25);
      expect(result).toBe(20);
    });

    it('should return 0 when total days is 0', () => {
      const result = attendanceCalculationService.calculateLatePercentage(5, 0);
      expect(result).toBe(0);
    });
  });

  describe('isLowAttendance', () => {
    it('should return true for low attendance', () => {
      const result = attendanceCalculationService.isLowAttendance(70, 75);
      expect(result).toBe(true);
    });

    it('should return false for sufficient attendance', () => {
      const result = attendanceCalculationService.isLowAttendance(80, 75);
      expect(result).toBe(false);
    });

    it('should use default threshold of 75', () => {
      const result = attendanceCalculationService.isLowAttendance(74);
      expect(result).toBe(true);

      const result2 = attendanceCalculationService.isLowAttendance(75);
      expect(result2).toBe(false);
    });
  });

  describe('getStudentAnalytics', () => {
    it('should calculate student analytics correctly', () => {
      const studentId = 'student-001';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const records: StudentAttendance[] = [
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-01'),
          status: 'present',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-02'),
          status: 'present',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-03'),
          status: 'absent',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-04'),
          status: 'late',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-05'),
          status: 'leave',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      records.forEach((record) => {
        store.saveStudentAttendance(record);
      });

      const analytics = attendanceCalculationService.getStudentAnalytics(
        studentId,
        startDate,
        endDate
      );

      expect(analytics.userId).toBe(studentId);
      expect(analytics.totalDays).toBe(5);
      expect(analytics.presentDays).toBe(3);
      expect(analytics.absentDays).toBe(1);
      expect(analytics.lateDays).toBe(1);
      expect(analytics.leaveDays).toBe(1);
      expect(analytics.attendancePercentage).toBe(60);
      expect(analytics.latePercentage).toBe(20);
    });

    it('should calculate subject-wise attendance', () => {
      const studentId = 'student-001';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const records: StudentAttendance[] = [
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-01'),
          status: 'present',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-02'),
          status: 'absent',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-03'),
          status: 'present',
          subject: 'English',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      records.forEach((record) => {
        store.saveStudentAttendance(record);
      });

      const analytics = attendanceCalculationService.getStudentAnalytics(
        studentId,
        startDate,
        endDate
      );

      expect(analytics.subjectWise).toBeDefined();
      expect(analytics.subjectWise?.length).toBe(2);

      const mathSubject = analytics.subjectWise?.find(
        (s) => s.subjectName === 'Math'
      );
      expect(mathSubject?.attendancePercentage).toBe(50);

      const englishSubject = analytics.subjectWise?.find(
        (s) => s.subjectName === 'English'
      );
      expect(englishSubject?.attendancePercentage).toBe(100);
    });

    it('should handle half-day attendance', () => {
      const studentId = 'student-001';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const records: StudentAttendance[] = [
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-01'),
          status: 'present',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-02'),
          status: 'half-day',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: uuidv4(),
          studentId,
          date: new Date('2024-01-03'),
          status: 'absent',
          subject: 'Math',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      records.forEach((record) => {
        store.saveStudentAttendance(record);
      });

      const analytics = attendanceCalculationService.getStudentAnalytics(
        studentId,
        startDate,
        endDate
      );

      expect(analytics.halfDays).toBe(1);
      expect(analytics.presentDays).toBe(2);
    });
  });

  describe('getTeacherAnalytics', () => {
    it('should calculate teacher analytics correctly', () => {
      const teacherId = 'teacher-001';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      for (let i = 1; i <= 20; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        store.saveTeacherAttendance({
          id: uuidv4(),
          teacherId,
          date,
          checkInTime: new Date(),
          lectureIds: [],
          timetableLinked: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const analytics = attendanceCalculationService.getTeacherAnalytics(
        teacherId,
        startDate,
        endDate
      );

      expect(analytics.userId).toBe(teacherId);
      expect(analytics.presentDays).toBe(20);
      expect(analytics.attendancePercentage).toBe(100);
    });
  });

  describe('getStaffAnalytics', () => {
    it('should calculate staff analytics correctly', () => {
      const staffId = 'staff-001';
      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      for (let i = 1; i <= 25; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        store.saveStaffAttendance({
          id: uuidv4(),
          staffId,
          date,
          shift: 'full-day',
          checkInTime: new Date(),
          breaks: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const analytics = attendanceCalculationService.getStaffAnalytics(
        staffId,
        startDate,
        endDate
      );

      expect(analytics.userId).toBe(staffId);
      expect(analytics.presentDays).toBe(25);
      expect(analytics.attendancePercentage).toBe(100);
    });
  });

  describe('calculateSalary', () => {
    it('should calculate salary correctly', () => {
      const baseSalary = 10000;
      const presentDays = 20;
      const totalDays = 25;

      const salary = attendanceCalculationService.calculateSalary(
        baseSalary,
        presentDays,
        totalDays,
        0
      );

      const expected = (baseSalary / totalDays) * presentDays;
      expect(salary).toBe(Math.round(expected));
    });

    it('should deduct salary for breaks', () => {
      const baseSalary = 10000;
      const presentDays = 20;
      const totalDays = 25;
      const breakDuration = 120;

      const salaryWithBreaks =
        attendanceCalculationService.calculateSalary(
          baseSalary,
          presentDays,
          totalDays,
          breakDuration
        );

      const salaryWithoutBreaks =
        attendanceCalculationService.calculateSalary(
          baseSalary,
          presentDays,
          totalDays,
          0
        );

      expect(salaryWithBreaks).toBeLessThan(salaryWithoutBreaks);
    });
  });
});
