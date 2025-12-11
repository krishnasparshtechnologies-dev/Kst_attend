import { Router, Request, Response } from 'express';
import { analyticsService } from '@/services/analyticsService';
import { attendanceCalculationService } from '@/services/attendanceCalculations';
import { notificationService } from '@/services/notificationService';

const router = Router();

router.get('/dashboard/:instituteId', (req: Request, res: Response) => {
  try {
    const { instituteId } = req.params;
    const data = analyticsService.getDashboardData(instituteId);
    res.json(data);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch dashboard data' });
  }
});

router.get('/daily/:userId/:instituteId', (req: Request, res: Response) => {
  try {
    const { userId, instituteId } = req.params;
    const analytics = analyticsService.getDailyReport(userId, instituteId);
    res.json(analytics || { error: 'User not found' });
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch daily report' });
  }
});

router.get('/weekly/:userId/:instituteId', (req: Request, res: Response) => {
  try {
    const { userId, instituteId } = req.params;
    const analytics = analyticsService.getWeeklyReport(userId, instituteId);
    res.json(analytics || { error: 'User not found' });
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch weekly report' });
  }
});

router.get('/monthly/:userId/:instituteId', (req: Request, res: Response) => {
  try {
    const { userId, instituteId } = req.params;
    const analytics = analyticsService.getMonthlyReport(userId, instituteId);
    res.json(analytics || { error: 'User not found' });
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch monthly report' });
  }
});

router.get(
  '/custom/:userId/:instituteId',
  (req: Request, res: Response) => {
    try {
      const { userId, instituteId } = req.params;
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          error: 'startDate and endDate query parameters are required',
        });
      }

      const analytics = analyticsService.getCustomPeriodReport(
        userId,
        instituteId,
        new Date(startDate as string),
        new Date(endDate as string)
      );

      res.json(analytics || { error: 'User not found' });
    } catch (error) {
      res.status(400).json({ error: 'Failed to fetch custom period report' });
    }
  }
);

router.post(
  '/check-low-attendance/:userId/:instituteId',
  async (req: Request, res: Response) => {
    try {
      const { userId, instituteId } = req.params;
      const { threshold } = req.body;

      const analytics = analyticsService.getWeeklyReport(userId, instituteId);

      if (
        analytics &&
        attendanceCalculationService.isLowAttendance(
          analytics.attendancePercentage,
          threshold || 75
        )
      ) {
        await notificationService.sendLowAttendanceAlert(
          userId,
          analytics.attendancePercentage
        );
        return res.json({
          lowAttendance: true,
          percentage: analytics.attendancePercentage,
          notificationSent: true,
        });
      }

      res.json({ lowAttendance: false });
    } catch (error) {
      res
        .status(400)
        .json({ error: 'Failed to check attendance' });
    }
  }
);

export default router;
