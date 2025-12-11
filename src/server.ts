import express from 'express';
import cors from 'cors';
import attendanceRoutes from '@/routes/attendance';
import analyticsRoutes from '@/routes/analytics';
import exportsRoutes from '@/routes/exports';
import approvalsRoutes from '@/routes/approvals';
import { store } from '@/db/store';
import { User, Institute } from '@/types/attendance';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/attendance', attendanceRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/exports', exportsRoutes);
app.use('/api/approvals', approvalsRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Seed data for testing
app.post('/api/seed', (req, res) => {
  try {
    store.clear();

    const instituteId = 'inst-001';
    const institute: Institute = {
      id: instituteId,
      name: 'Example Educational Institute',
      address: '123 Education Street',
      phone: '+1-800-SCHOOL',
      email: 'admin@school.edu',
      branding: {
        primaryColor: '#1F3A93',
        secondaryColor: '#6DB3F2',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.saveInstitute(institute);

    const students: User[] = [
      {
        id: 'student-001',
        name: 'John Doe',
        email: 'john@student.edu',
        phone: '+1-555-0001',
        role: 'student',
        instituteId,
        parentEmail: 'parent-john@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'student-002',
        name: 'Jane Smith',
        email: 'jane@student.edu',
        phone: '+1-555-0002',
        role: 'student',
        instituteId,
        parentEmail: 'parent-jane@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'student-003',
        name: 'Bob Johnson',
        email: 'bob@student.edu',
        phone: '+1-555-0003',
        role: 'student',
        instituteId,
        parentEmail: 'parent-bob@email.com',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const teachers: User[] = [
      {
        id: 'teacher-001',
        name: 'Dr. Alice Brown',
        email: 'alice@teacher.edu',
        phone: '+1-555-1001',
        role: 'teacher',
        instituteId,
        departmentId: 'dept-001',
        designation: 'Senior Teacher',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'teacher-002',
        name: 'Prof. Charlie Wilson',
        email: 'charlie@teacher.edu',
        phone: '+1-555-1002',
        role: 'teacher',
        instituteId,
        departmentId: 'dept-002',
        designation: 'Teacher',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const staff: User[] = [
      {
        id: 'staff-001',
        name: 'Diana Davis',
        email: 'diana@staff.edu',
        phone: '+1-555-2001',
        role: 'staff',
        instituteId,
        designation: 'Office Manager',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const coordinators: User[] = [
      {
        id: 'coord-001',
        name: 'Edward Miller',
        email: 'edward@coord.edu',
        phone: '+1-555-3001',
        role: 'coordinator',
        instituteId,
        designation: 'Attendance Coordinator',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    [...students, ...teachers, ...staff, ...coordinators].forEach((user) => {
      store.saveUser(user);
    });

    res.json({
      message: 'Seed data created successfully',
      institute,
      users: { students: students.length, teachers: teachers.length, staff: staff.length, coordinators: coordinators.length },
    });
  } catch (error) {
    res.status(400).json({ error: 'Failed to seed data' });
  }
});

app.listen(PORT, () => {
  console.log(`Attendance Insights Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;
