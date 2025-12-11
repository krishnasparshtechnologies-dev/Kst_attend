import { v4 as uuidv4 } from 'uuid';
import { AttendanceNotification, User } from '@/types/attendance';
import { store } from '@/db/store';

interface NotificationChannel {
  email?: string;
  sms?: string;
  pushToken?: string;
}

export class NotificationService {
  async sendLateArrivalNotification(
    studentId: string,
    arrivalTime: Date
  ): Promise<void> {
    const user = store.getUser(studentId);
    if (!user) return;

    const notification: AttendanceNotification = {
      id: uuidv4(),
      recipientId: studentId,
      recipientEmail: user.email,
      type: 'late_arrival',
      subjectId: studentId,
      subject: `Late Arrival Alert - ${user.name}`,
      date: new Date(),
      message: `Your child ${user.name} arrived late at ${arrivalTime.toLocaleTimeString()}. Please contact the school if you have any concerns.`,
      channel: ['email', 'sms'],
      sent: false,
      createdAt: new Date(),
    };

    store.saveNotification(notification);
    await this.queueForDispatch(notification);
  }

  async sendAbsenceNotification(studentId: string): Promise<void> {
    const user = store.getUser(studentId);
    if (!user || !user.parentEmail) return;

    const notification: AttendanceNotification = {
      id: uuidv4(),
      recipientId: studentId,
      recipientEmail: user.parentEmail,
      type: 'absence',
      subjectId: studentId,
      subject: `Absence Alert - ${user.name}`,
      date: new Date(),
      message: `${user.name} was marked absent today. Please contact the school or explain the absence.`,
      channel: ['email', 'sms'],
      sent: false,
      createdAt: new Date(),
    };

    store.saveNotification(notification);
    await this.queueForDispatch(notification);
  }

  async sendLowAttendanceAlert(
    studentId: string,
    percentage: number
  ): Promise<void> {
    const user = store.getUser(studentId);
    if (!user || !user.parentEmail) return;

    const notification: AttendanceNotification = {
      id: uuidv4(),
      recipientId: studentId,
      recipientEmail: user.parentEmail,
      type: 'low_attendance',
      subjectId: studentId,
      subject: `Low Attendance Alert - ${user.name}`,
      date: new Date(),
      message: `${user.name}'s attendance has dropped to ${percentage}%. Please ensure regular attendance for better academic progress.`,
      channel: ['email'],
      sent: false,
      createdAt: new Date(),
    };

    store.saveNotification(notification);
    await this.queueForDispatch(notification);
  }

  async sendReminder(
    userId: string,
    reminderType: string
  ): Promise<void> {
    const user = store.getUser(userId);
    if (!user) return;

    const notification: AttendanceNotification = {
      id: uuidv4(),
      recipientId: userId,
      recipientEmail: user.email,
      type: 'reminder',
      subjectId: userId,
      subject: `Reminder - ${reminderType}`,
      date: new Date(),
      message: `This is a reminder about ${reminderType}. Please take necessary action.`,
      channel: ['email', 'push'],
      sent: false,
      createdAt: new Date(),
    };

    store.saveNotification(notification);
    await this.queueForDispatch(notification);
  }

  async sendBulkNotifications(notifications: AttendanceNotification[]): Promise<void> {
    for (const notification of notifications) {
      store.saveNotification(notification);
      await this.queueForDispatch(notification);
    }
  }

  async dispatchPendingNotifications(): Promise<number> {
    const unsentNotifications = store.getUnsentNotifications();
    let dispatchedCount = 0;

    for (const notification of unsentNotifications) {
      try {
        await this.dispatchNotification(notification);
        notification.sent = true;
        notification.sentAt = new Date();
        store.saveNotification(notification);
        dispatchedCount++;
      } catch (error) {
        console.error(`Failed to dispatch notification ${notification.id}:`, error);
      }
    }

    return dispatchedCount;
  }

  private async queueForDispatch(notification: AttendanceNotification): Promise<void> {
    store.saveNotification(notification);
  }

  private async dispatchNotification(notification: AttendanceNotification): Promise<void> {
    if (notification.channel.includes('email')) {
      await this.sendEmail(
        notification.recipientEmail,
        notification.subject,
        notification.message
      );
    }

    if (notification.channel.includes('sms')) {
      await this.sendSMS(
        notification.recipientId,
        notification.message
      );
    }

    if (notification.channel.includes('push')) {
      await this.sendPushNotification(
        notification.recipientId,
        notification.subject,
        notification.message
      );
    }
  }

  private async sendEmail(email: string, subject: string, message: string): Promise<void> {
    console.log(`[EMAIL] Sending to ${email}: ${subject}`);
    console.log(`[EMAIL] Message: ${message}`);
  }

  private async sendSMS(userId: string, message: string): Promise<void> {
    console.log(`[SMS] Sending to user ${userId}: ${message}`);
  }

  private async sendPushNotification(
    userId: string,
    title: string,
    message: string
  ): Promise<void> {
    console.log(`[PUSH] Sending to user ${userId}`);
    console.log(`[PUSH] Title: ${title}, Message: ${message}`);
  }
}

export const notificationService = new NotificationService();
