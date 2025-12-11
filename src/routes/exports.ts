import { Router, Request, Response } from 'express';
import { exportService } from '@/services/exportService';
import { analyticsService } from '@/services/analyticsService';
import { store } from '@/db/store';

const router = Router();

router.post('/pdf', async (req: Request, res: Response) => {
  try {
    const { instituteId, period = 'daily', userIds } = req.body;

    if (!instituteId) {
      return res.status(400).json({ error: 'instituteId is required' });
    }

    const analytics = [];

    if (userIds && Array.isArray(userIds)) {
      for (const userId of userIds) {
        const report = analyticsService.getCustomPeriodReport(
          userId,
          instituteId,
          new Date(new Date().setDate(new Date().getDate() - 30)),
          new Date()
        );
        if (report) {
          analytics.push(report);
        }
      }
    } else {
      const users = store.getUsersByInstitute(instituteId);
      for (const user of users) {
        const report = analyticsService.getCustomPeriodReport(
          user.id,
          instituteId,
          new Date(new Date().setDate(new Date().getDate() - 30)),
          new Date()
        );
        if (report) {
          analytics.push(report);
        }
      }
    }

    const buffer = await exportService.generatePDFReport(
      analytics,
      instituteId,
      period
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="attendance_${period}_${Date.now()}.pdf"`
    );
    res.send(buffer);
  } catch (error) {
    res.status(400).json({ error: 'Failed to generate PDF' });
  }
});

router.post('/excel', async (req: Request, res: Response) => {
  try {
    const { instituteId, period = 'daily', userIds } = req.body;

    if (!instituteId) {
      return res.status(400).json({ error: 'instituteId is required' });
    }

    const analytics = [];

    if (userIds && Array.isArray(userIds)) {
      for (const userId of userIds) {
        const report = analyticsService.getCustomPeriodReport(
          userId,
          instituteId,
          new Date(new Date().setDate(new Date().getDate() - 30)),
          new Date()
        );
        if (report) {
          analytics.push(report);
        }
      }
    } else {
      const users = store.getUsersByInstitute(instituteId);
      for (const user of users) {
        const report = analyticsService.getCustomPeriodReport(
          user.id,
          instituteId,
          new Date(new Date().setDate(new Date().getDate() - 30)),
          new Date()
        );
        if (report) {
          analytics.push(report);
        }
      }
    }

    const buffer = await exportService.generateExcelReport(
      analytics,
      instituteId,
      period
    );

    res.setHeader('Content-Type', 'application/vnd.ms-excel');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="attendance_${period}_${Date.now()}.xlsx"`
    );
    res.send(buffer);
  } catch (error) {
    res.status(400).json({ error: 'Failed to generate Excel' });
  }
});

export default router;
