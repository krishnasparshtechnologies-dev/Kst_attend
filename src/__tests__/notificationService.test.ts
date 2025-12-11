import { notificationService } from '@/services/notificationService';
import { store } from '@/db/store';
import { User } from '@/types/attendance';

describe('NotificationService', () => {
  beforeEach(() => {
    store.clear();
  });

  describe('sendLateArrivalNotification', () => {
    it('should create a late arrival notification', async () => {
      const user: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        parentEmail: 'parent@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user);

      await notificationService.sendLateArrivalNotification(
        'student-001',
        new Date()
      );

      const notifications = store.getNotificationsByRecipient('student-001');

      expect(notifications.length).toBe(1);
      expect(notifications[0].type).toBe('late_arrival');
      expect(notifications[0].channel).toContain('email');
      expect(notifications[0].channel).toContain('sms');
    });

    it('should not create notification if user does not exist', async () => {
      await notificationService.sendLateArrivalNotification(
        'nonexistent',
        new Date()
      );

      const notifications = store.getNotificationsByRecipient('nonexistent');
      expect(notifications.length).toBe(0);
    });
  });

  describe('sendAbsenceNotification', () => {
    it('should create an absence notification', async () => {
      const user: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        parentEmail: 'parent@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user);

      await notificationService.sendAbsenceNotification('student-001');

      const notifications = store.getNotificationsByRecipient('student-001');

      expect(notifications.length).toBe(1);
      expect(notifications[0].type).toBe('absence');
    });

    it('should not create notification if user has no parent email', async () => {
      const user: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user);

      await notificationService.sendAbsenceNotification('student-001');

      const notifications = store.getNotificationsByRecipient('student-001');
      expect(notifications.length).toBe(0);
    });
  });

  describe('sendLowAttendanceAlert', () => {
    it('should create a low attendance alert', async () => {
      const user: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        parentEmail: 'parent@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user);

      await notificationService.sendLowAttendanceAlert('student-001', 60);

      const notifications = store.getNotificationsByRecipient('student-001');

      expect(notifications.length).toBe(1);
      expect(notifications[0].type).toBe('low_attendance');
      expect(notifications[0].message).toContain('60%');
    });
  });

  describe('sendReminder', () => {
    it('should create a reminder notification', async () => {
      const user: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user);

      await notificationService.sendReminder('student-001', 'fee submission');

      const notifications = store.getNotificationsByRecipient('student-001');

      expect(notifications.length).toBe(1);
      expect(notifications[0].type).toBe('reminder');
      expect(notifications[0].message).toContain('fee submission');
    });
  });

  describe('sendBulkNotifications', () => {
    it('should send multiple notifications', async () => {
      const user1: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        parentEmail: 'parent@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const user2: User = {
        id: 'student-002',
        name: 'Jane Smith',
        email: 'jane@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        parentEmail: 'parent2@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user1);
      store.saveUser(user2);

      await notificationService.sendAbsenceNotification('student-001');
      await notificationService.sendAbsenceNotification('student-002');

      const notificationsForUser1 = store.getNotificationsByRecipient(
        'student-001'
      );
      const notificationsForUser2 = store.getNotificationsByRecipient(
        'student-002'
      );

      expect(notificationsForUser1.length).toBe(1);
      expect(notificationsForUser2.length).toBe(1);
    });
  });

  describe('dispatchPendingNotifications', () => {
    it('should mark notifications as sent', async () => {
      const user: User = {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        role: 'student',
        instituteId: 'inst-001',
        parentEmail: 'parent@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      store.saveUser(user);

      await notificationService.sendAbsenceNotification('student-001');

      const unsentBefore = store.getUnsentNotifications();
      expect(unsentBefore.length).toBe(1);

      const dispatchedCount =
        await notificationService.dispatchPendingNotifications();

      expect(dispatchedCount).toBe(1);

      const unsentAfter = store.getUnsentNotifications();
      expect(unsentAfter.length).toBe(0);
    });
  });
});
