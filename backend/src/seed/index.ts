import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Permission } from '../models/Permission';
import { Role } from '../models/Role';
import { User } from '../models/User';
import { hashPassword } from '../utils/password';
import { generateQRCode } from '../utils/qrcode';

dotenv.config();

const permissions = [
  { name: 'user:create', description: 'Create users', resource: 'user', action: 'create' },
  { name: 'user:read', description: 'View users', resource: 'user', action: 'read' },
  { name: 'user:update', description: 'Update users', resource: 'user', action: 'update' },
  { name: 'user:delete', description: 'Delete users', resource: 'user', action: 'delete' },
  { name: 'user:manage', description: 'Manage all users', resource: 'user', action: 'manage' },
  { name: 'role:read', description: 'View roles', resource: 'role', action: 'read' },
  { name: 'role:manage', description: 'Manage roles', resource: 'role', action: 'manage' },
  { name: 'course:create', description: 'Create courses', resource: 'course', action: 'create' },
  { name: 'course:read', description: 'View courses', resource: 'course', action: 'read' },
  { name: 'course:update', description: 'Update courses', resource: 'course', action: 'update' },
  { name: 'course:delete', description: 'Delete courses', resource: 'course', action: 'delete' },
  { name: 'attendance:create', description: 'Mark attendance', resource: 'attendance', action: 'create' },
  { name: 'attendance:read', description: 'View attendance', resource: 'attendance', action: 'read' },
  { name: 'attendance:update', description: 'Update attendance', resource: 'attendance', action: 'update' },
  { name: 'grade:create', description: 'Create grades', resource: 'grade', action: 'create' },
  { name: 'grade:read', description: 'View grades', resource: 'grade', action: 'read' },
  { name: 'grade:update', description: 'Update grades', resource: 'grade', action: 'update' },
];

const roles = [
  {
    name: 'Student',
    description: 'Student role with access to view courses and grades',
    dashboardRoute: '/dashboard/student',
    permissions: ['user:read', 'course:read', 'attendance:read', 'grade:read'],
  },
  {
    name: 'Teacher',
    description: 'Teacher role with access to manage courses and grades',
    dashboardRoute: '/dashboard/teacher',
    permissions: [
      'user:read',
      'course:read',
      'course:update',
      'attendance:create',
      'attendance:read',
      'attendance:update',
      'grade:create',
      'grade:read',
      'grade:update',
    ],
  },
  {
    name: 'Staff',
    description: 'Staff role with access to view users and courses',
    dashboardRoute: '/dashboard/staff',
    permissions: ['user:read', 'course:read', 'attendance:read', 'grade:read'],
  },
  {
    name: 'Coordinator',
    description: 'Coordinator role with extended management capabilities',
    dashboardRoute: '/dashboard/coordinator',
    permissions: [
      'user:create',
      'user:read',
      'user:update',
      'role:read',
      'course:create',
      'course:read',
      'course:update',
      'course:delete',
      'attendance:create',
      'attendance:read',
      'attendance:update',
      'grade:create',
      'grade:read',
      'grade:update',
    ],
  },
  {
    name: 'Admin',
    description: 'Administrator with full system access',
    dashboardRoute: '/dashboard/admin',
    permissions: [
      'user:create',
      'user:read',
      'user:update',
      'user:delete',
      'user:manage',
      'role:read',
      'role:manage',
      'course:create',
      'course:read',
      'course:update',
      'course:delete',
      'attendance:create',
      'attendance:read',
      'attendance:update',
      'grade:create',
      'grade:read',
      'grade:update',
    ],
  },
];

const users = [
  {
    email: 'admin@example.com',
    password: 'Admin123!',
    firstName: 'Admin',
    lastName: 'User',
    role: 'Admin',
  },
  {
    email: 'coordinator@example.com',
    password: 'Coord123!',
    firstName: 'John',
    lastName: 'Coordinator',
    role: 'Coordinator',
  },
  {
    email: 'teacher@example.com',
    password: 'Teacher123!',
    firstName: 'Jane',
    lastName: 'Teacher',
    role: 'Teacher',
  },
  {
    email: 'staff@example.com',
    password: 'Staff123!',
    firstName: 'Bob',
    lastName: 'Staff',
    role: 'Staff',
  },
  {
    email: 'student@example.com',
    password: 'Student123!',
    firstName: 'Alice',
    lastName: 'Student',
    role: 'Student',
  },
  {
    phone: '+1234567890',
    password: 'Phone123!',
    firstName: 'Phone',
    lastName: 'User',
    role: 'Student',
  },
];

async function seed() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/auth-rbac';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await Role.deleteMany({});
    await Permission.deleteMany({});
    console.log('Cleared existing data');

    const createdPermissions = await Permission.insertMany(permissions);
    console.log(`Created ${createdPermissions.length} permissions`);

    for (const roleData of roles) {
      const rolePermissions = createdPermissions.filter((p) =>
        roleData.permissions.includes(p.name)
      );

      await Role.create({
        name: roleData.name,
        description: roleData.description,
        dashboardRoute: roleData.dashboardRoute,
        permissions: rolePermissions.map((p) => p._id),
      });
    }
    console.log(`Created ${roles.length} roles`);

    for (const userData of users) {
      const role = await Role.findOne({ name: userData.role });

      if (!role) {
        console.error(`Role ${userData.role} not found`);
        continue;
      }

      const hashedPassword = await hashPassword(userData.password);

      const user = await User.create({
        email: userData.email,
        phone: userData.phone,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
        role: role._id,
      });

      const qrData = JSON.stringify({
        id: user._id.toString(),
        name: `${user.firstName} ${user.lastName}`,
        role: role.name,
      });

      const qrCode = await generateQRCode(qrData);
      user.qrCodeData = qrCode;
      await user.save();
    }
    console.log(`Created ${users.length} users`);

    console.log('\nSeed data created successfully!');
    console.log('\nDefault users:');
    users.forEach((u) => {
      console.log(`  ${u.role}: ${u.email || u.phone} / ${u.password}`);
    });

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
