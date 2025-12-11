import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  StudentAttendance,
  TeacherAttendance,
  StaffAttendance,
} from '@/types/attendance';
import { store } from '@/db/store';
import { notificationService } from '@/services/notificationService';
import { attendanceCalculationService } from '@/services/attendanceCalculations';

const router = Router();

// Student Attendance
router.post('/student/:studentId', async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;
    const { date, status, subject, remarks } = req.body;

    const attendance: StudentAttendance = {
      id: uuidv4(),
      studentId,
      date: new Date(date),
      status,
      subject,
      remarks,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.saveStudentAttendance(attendance);

    if (status === 'late') {
      await notificationService.sendLateArrivalNotification(
        studentId,
        attendance.date
      );
    } else if (status === 'absent') {
      await notificationService.sendAbsenceNotification(studentId);
    }

    res.status(201).json(attendance);
  } catch (error) {
    res.status(400).json({ error: 'Failed to record attendance' });
  }
});

router.get('/student/:studentId', async (req: Request, res: Response) => {
  try {
    const { studentId } = req.params;
    const { startDate, endDate } = req.query;

    if (startDate && endDate) {
      const records = store.getStudentAttendanceRange(
        studentId,
        new Date(startDate as string),
        new Date(endDate as string)
      );
      return res.json(records);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const record = store.getStudentAttendanceByDate(studentId, today);
    res.json(record || null);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch attendance' });
  }
});

// Teacher Attendance
router.post('/teacher/:teacherId/checkin', async (req: Request, res: Response) => {
  try {
    const { teacherId } = req.params;
    const { lectureIds } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let attendance = store.getTeacherAttendanceByDate(teacherId, today);

    if (!attendance) {
      attendance = {
        id: uuidv4(),
        teacherId,
        date: today,
        checkInTime: new Date(),
        lectureIds: lectureIds || [],
        timetableLinked: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.saveTeacherAttendance(attendance);
    } else {
      attendance.checkInTime = new Date();
      if (lectureIds) {
        attendance.lectureIds = lectureIds;
      }
      attendance.updatedAt = new Date();
      store.saveTeacherAttendance(attendance);
    }

    res.status(200).json(attendance);
  } catch (error) {
    res.status(400).json({ error: 'Failed to check in' });
  }
});

router.post('/teacher/:teacherId/checkout', async (req: Request, res: Response) => {
  try {
    const { teacherId } = req.params;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = store.getTeacherAttendanceByDate(teacherId, today);

    if (!attendance) {
      return res.status(404).json({ error: 'No attendance record found' });
    }

    attendance.checkOutTime = new Date();
    attendance.updatedAt = new Date();
    store.saveTeacherAttendance(attendance);

    res.json(attendance);
  } catch (error) {
    res.status(400).json({ error: 'Failed to check out' });
  }
});

router.get('/teacher/:teacherId', async (req: Request, res: Response) => {
  try {
    const { teacherId } = req.params;
    const { startDate, endDate } = req.query;

    if (startDate && endDate) {
      const records = store.getTeacherAttendanceRange(
        teacherId,
        new Date(startDate as string),
        new Date(endDate as string)
      );
      return res.json(records);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const record = store.getTeacherAttendanceByDate(teacherId, today);
    res.json(record || null);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch attendance' });
  }
});

// Staff Attendance
router.post('/staff/:staffId/checkin', async (req: Request, res: Response) => {
  try {
    const { staffId } = req.params;
    const { shift } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance: StaffAttendance = {
      id: uuidv4(),
      staffId,
      date: today,
      shift: shift || 'full-day',
      checkInTime: new Date(),
      breaks: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.saveStaffAttendance(attendance);
    res.status(201).json(attendance);
  } catch (error) {
    res.status(400).json({ error: 'Failed to check in' });
  }
});

router.post('/staff/:staffId/checkout', async (req: Request, res: Response) => {
  try {
    const { staffId } = req.params;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = store.getStaffAttendanceByDate(staffId, today);

    if (!attendance) {
      return res.status(404).json({ error: 'No attendance record found' });
    }

    attendance.checkOutTime = new Date();
    attendance.updatedAt = new Date();
    store.saveStaffAttendance(attendance);

    res.json(attendance);
  } catch (error) {
    res.status(400).json({ error: 'Failed to check out' });
  }
});

router.get('/staff/:staffId', async (req: Request, res: Response) => {
  try {
    const { staffId } = req.params;
    const { startDate, endDate } = req.query;

    if (startDate && endDate) {
      const records = store.getStaffAttendanceRange(
        staffId,
        new Date(startDate as string),
        new Date(endDate as string)
      );
      return res.json(records);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const record = store.getStaffAttendanceByDate(staffId, today);
    res.json(record || null);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch attendance' });
  }
});

export default router;
