import { store } from '@/db/store';
import { User, StudentAttendance, Institute } from '@/types/attendance';
import { v4 as uuidv4 } from 'uuid';
import { analyticsService } from '@/services/analyticsService';
import { exportService } from '@/services/exportService';
import { attendanceCalculationService } from '@/services/attendanceCalculations';
import { approvalService } from '@/services/approvalService';
import { notificationService } from '@/services/notificationService';

describe('Attendance System Integration Tests', () => {
  const instituteId = 'inst-integration-001';

  beforeEach(() => {
    store.clear();

    const institute: Institute = {
      id: instituteId,
      name: 'Integration Test Institute',
      address: '123 Test Avenue',
      phone: '+1-800-TEST',
      email: 'test@institute.edu',
      branding: {
        primaryColor: '#1F3A93',
        secondaryColor: '#6DB3F2',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.saveInstitute(institute);
  });

  describe('Complete Student Attendance Workflow', () => {
    it('should track student attendance and generate analytics', () => {
      const student: User = {
        id: 'student-integration-001',
        name: 'Integration Test Student',
        email: 'student@test.edu',
        role: 'student',
        instituteId,
        parentEmail: 'parent@test.edu',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      const startDate = new Date('2024-01-01');
      const endDate = new Date('2024-01-31');

      const attendanceRecords: StudentAttendance[] = [];

      for (let i = 1; i <= 20; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        const statuses = ['present', 'present', 'present', 'late', 'absent'] as const;
        const status = statuses[(i - 1) % statuses.length];

        const record: StudentAttendance = {
          id: uuidv4(),
          studentId: student.id,
          date,
          status,
          subject: i % 2 === 0 ? 'Mathematics' : 'English',
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        store.saveStudentAttendance(record);
        attendanceRecords.push(record);
      }

      const analytics = attendanceCalculationService.getStudentAnalytics(
        student.id,
        startDate,
        endDate
      );

      expect(analytics).toBeDefined();
      expect(analytics.presentDays).toBeGreaterThan(0);
      expect(analytics.attendancePercentage).toBeGreaterThan(0);
      expect(analytics.subjectWise?.length).toBeGreaterThan(0);

      const mathAnalytics = analytics.subjectWise?.find(
        (s) => s.subjectName === 'Mathematics'
      );
      expect(mathAnalytics).toBeDefined();
      expect(mathAnalytics?.attendancePercentage).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Teacher Attendance with Lecture Tracking', () => {
    it('should track teacher check-in/out and lectures', () => {
      const teacher: User = {
        id: 'teacher-integration-001',
        name: 'Integration Test Teacher',
        email: 'teacher@test.edu',
        role: 'teacher',
        instituteId,
        departmentId: 'dept-001',
        designation: 'Senior Teacher',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(teacher);

      for (let i = 1; i <= 20; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        store.saveTeacherAttendance({
          id: uuidv4(),
          teacherId: teacher.id,
          date,
          checkInTime: new Date(date.getTime() + 1000 * 60 * 5),
          checkOutTime: new Date(date.getTime() + 1000 * 60 * 60 * 8),
          lectureIds: [`lecture-${i}-1`, `lecture-${i}-2`],
          timetableLinked: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const analytics = attendanceCalculationService.getTeacherAnalytics(
        teacher.id,
        new Date('2024-01-01'),
        new Date('2024-01-31')
      );

      expect(analytics.presentDays).toBe(20);
      expect(analytics.attendancePercentage).toBe(100);
    });
  });

  describe('Staff Attendance with Salary Calculation', () => {
    it('should calculate staff salary based on attendance', () => {
      const staff: User = {
        id: 'staff-integration-001',
        name: 'Integration Test Staff',
        email: 'staff@test.edu',
        role: 'staff',
        instituteId,
        designation: 'Administrative Staff',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(staff);

      const baseSalary = 30000;
      const presentDays = 22;
      const totalDays = 25;

      const salary = attendanceCalculationService.calculateSalary(
        baseSalary,
        presentDays,
        totalDays,
        0
      );

      expect(salary).toBe(Math.round((baseSalary / totalDays) * presentDays));
      expect(salary).toBeLessThanOrEqual(baseSalary);
    });
  });

  describe('Coordinator Approval Workflow', () => {
    it('should manage approval requests from coordinators', () => {
      const coordinator: User = {
        id: 'coord-integration-001',
        name: 'Integration Test Coordinator',
        email: 'coord@test.edu',
        role: 'coordinator',
        instituteId,
        designation: 'Attendance Coordinator',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(coordinator);

      const approval = approvalService.createApprovalRequest(
        coordinator.id,
        'student-integration-001',
        'student',
        'Medical leave request'
      );

      expect(approval.status).toBe('pending');

      const approved = approvalService.approveRequest(
        approval.id,
        coordinator.id
      );

      expect(approved?.status).toBe('approved');

      const pendingApprovals = approvalService.getPendingApprovals();
      expect(pendingApprovals.every((a) => a.id !== approval.id)).toBe(true);
    });
  });

  describe('Dashboard Analytics Generation', () => {
    it('should generate comprehensive dashboard data', () => {
      const students: User[] = [
        {
          id: 'student-dash-001',
          name: 'Student 1',
          email: 'student1@test.edu',
          role: 'student',
          instituteId,
          parentEmail: 'parent1@test.edu',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'student-dash-002',
          name: 'Student 2',
          email: 'student2@test.edu',
          role: 'student',
          instituteId,
          parentEmail: 'parent2@test.edu',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const teachers: User[] = [
        {
          id: 'teacher-dash-001',
          name: 'Teacher 1',
          email: 'teacher1@test.edu',
          role: 'teacher',
          instituteId,
          departmentId: 'dept-001',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      [...students, ...teachers].forEach((user) => store.saveUser(user));

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      store.saveStudentAttendance({
        id: uuidv4(),
        studentId: 'student-dash-001',
        date: today,
        status: 'present',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      store.saveStudentAttendance({
        id: uuidv4(),
        studentId: 'student-dash-002',
        date: today,
        status: 'late',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      store.saveTeacherAttendance({
        id: uuidv4(),
        teacherId: 'teacher-dash-001',
        date: today,
        checkInTime: new Date(),
        lectureIds: [],
        timetableLinked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const dashboard = analyticsService.getDashboardData(instituteId);

      expect(dashboard.realTimePresence.total).toBe(3);
      expect(dashboard.realTimePresence.present).toBe(3);
      expect(dashboard.realTimePresence.absent).toBe(0);
      expect(dashboard.realTimePresence.late).toBe(1);
      expect(dashboard.trends).toBeDefined();
      expect(dashboard.trends.length).toBeGreaterThan(0);
    });
  });

  describe('Export Generation', () => {
    it('should generate PDF export with all analytics', async () => {
      const student: User = {
        id: 'student-export-001',
        name: 'Export Test Student',
        email: 'student@test.edu',
        role: 'student',
        instituteId,
        parentEmail: 'parent@test.edu',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      for (let i = 1; i <= 15; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        store.saveStudentAttendance({
          id: uuidv4(),
          studentId: student.id,
          date,
          status: i % 4 === 0 ? 'absent' : 'present',
          subject: 'Mathematics',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const analytics = attendanceCalculationService.getStudentAnalytics(
        student.id,
        new Date('2024-01-01'),
        new Date('2024-01-31')
      );

      const pdfBuffer = await exportService.generatePDFReport(
        [analytics],
        instituteId,
        'monthly'
      );

      expect(pdfBuffer).toBeDefined();
      expect(pdfBuffer.length).toBeGreaterThan(0);
    });

    it('should generate Excel export with tabular data', async () => {
      const student: User = {
        id: 'student-excel-001',
        name: 'Excel Test Student',
        email: 'student@test.edu',
        role: 'student',
        instituteId,
        parentEmail: 'parent@test.edu',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      for (let i = 1; i <= 15; i++) {
        const date = new Date('2024-01-01');
        date.setDate(date.getDate() + i - 1);

        store.saveStudentAttendance({
          id: uuidv4(),
          studentId: student.id,
          date,
          status: i % 5 === 0 ? 'absent' : 'present',
          subject: 'English',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const analytics = attendanceCalculationService.getStudentAnalytics(
        student.id,
        new Date('2024-01-01'),
        new Date('2024-01-31')
      );

      const excelBuffer = await exportService.generateExcelReport(
        [analytics],
        instituteId,
        'monthly'
      );

      expect(excelBuffer).toBeDefined();
      expect(excelBuffer.length).toBeGreaterThan(0);
    });
  });

  describe('Notification System', () => {
    it('should send notifications for late arrivals', async () => {
      const student: User = {
        id: 'student-notif-001',
        name: 'Notification Test Student',
        email: 'student@test.edu',
        role: 'student',
        instituteId,
        parentEmail: 'parent@test.edu',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      await notificationService.sendLateArrivalNotification(
        student.id,
        new Date()
      );

      const notifications = store.getNotificationsByRecipient(student.id);

      expect(notifications.length).toBeGreaterThan(0);
      expect(notifications[0].type).toBe('late_arrival');
      expect(notifications[0].sent).toBe(false);
    });

    it('should dispatch pending notifications', async () => {
      const student: User = {
        id: 'student-dispatch-001',
        name: 'Dispatch Test Student',
        email: 'student@test.edu',
        role: 'student',
        instituteId,
        parentEmail: 'parent@test.edu',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      await notificationService.sendAbsenceNotification(student.id);
      await notificationService.sendAbsenceNotification(student.id);

      let unsentCount = store.getUnsentNotifications().length;
      expect(unsentCount).toBe(2);

      const dispatchedCount =
        await notificationService.dispatchPendingNotifications();

      expect(dispatchedCount).toBe(2);

      unsentCount = store.getUnsentNotifications().length;
      expect(unsentCount).toBe(0);
    });
  });

  describe('Low Attendance Detection', () => {
    it('should detect and alert on low attendance', async () => {
      const student: User = {
        id: 'student-low-att-001',
        name: 'Low Attendance Student',
        email: 'student@test.edu',
        role: 'student',
        instituteId,
        parentEmail: 'parent@test.edu',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(student);

      for (let i = 1; i <= 10; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);

        store.saveStudentAttendance({
          id: uuidv4(),
          studentId: student.id,
          date,
          status: i <= 3 ? 'present' : 'absent',
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const analytics = analyticsService.getWeeklyReport(
        student.id,
        instituteId
      );

      expect(analytics).toBeDefined();

      if (analytics) {
        const isLow = attendanceCalculationService.isLowAttendance(
          analytics.attendancePercentage,
          75
        );

        if (isLow) {
          await notificationService.sendLowAttendanceAlert(
            student.id,
            analytics.attendancePercentage
          );

          const notifications = store.getNotificationsByRecipient(student.id);
          const lowAttentionNotif = notifications.find(
            (n) => n.type === 'low_attendance'
          );

          expect(lowAttentionNotif).toBeDefined();
        }
      }
    });
  });
});
