import request from 'supertest';
import app from '../src/server';
import { Role } from '../src/models/Role';
import { Permission } from '../src/models/Permission';

describe('RBAC Tests', () => {
  let studentToken: string;
  let adminToken: string;
  let coordinatorToken: string;

  beforeEach(async () => {
    const userReadPermission = await Permission.create({
      name: 'user:read',
      description: 'Read users',
      resource: 'user',
      action: 'read',
    });

    const userManagePermission = await Permission.create({
      name: 'user:manage',
      description: 'Manage users',
      resource: 'user',
      action: 'manage',
    });

    const userCreatePermission = await Permission.create({
      name: 'user:create',
      description: 'Create users',
      resource: 'user',
      action: 'create',
    });

    await Role.create({
      name: 'Student',
      description: 'Student role',
      dashboardRoute: '/dashboard/student',
      permissions: [userReadPermission._id],
    });

    await Role.create({
      name: 'Admin',
      description: 'Admin role',
      dashboardRoute: '/dashboard/admin',
      permissions: [userReadPermission._id, userManagePermission._id, userCreatePermission._id],
    });

    await Role.create({
      name: 'Coordinator',
      description: 'Coordinator role',
      dashboardRoute: '/dashboard/coordinator',
      permissions: [userReadPermission._id, userCreatePermission._id],
    });

    const studentResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'student@test.com',
        password: 'Password123!',
        firstName: 'Student',
        lastName: 'Test',
        roleName: 'Student',
      });
    studentToken = studentResponse.body.accessToken;

    const adminResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'admin@test.com',
        password: 'Password123!',
        firstName: 'Admin',
        lastName: 'Test',
        roleName: 'Admin',
      });
    adminToken = adminResponse.body.accessToken;

    const coordinatorResponse = await request(app)
      .post('/api/auth/register')
      .send({
        email: 'coordinator@test.com',
        password: 'Password123!',
        firstName: 'Coordinator',
        lastName: 'Test',
        roleName: 'Coordinator',
      });
    coordinatorToken = coordinatorResponse.body.accessToken;
  });

  describe('Role-based Access Control', () => {
    it('should allow admin to access user management endpoints', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('users');
    });

    it('should allow coordinator to access user management endpoints', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${coordinatorToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('users');
    });

    it('should deny student access to user management endpoints', async () => {
      const response = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Forbidden');
    });

    it('should allow admin to create users', async () => {
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'newuser@test.com',
          password: 'Password123!',
          firstName: 'New',
          lastName: 'User',
          roleName: 'Student',
        });

      expect(response.status).toBe(201);
      expect(response.body.user.email).toBe('newuser@test.com');
    });

    it('should allow coordinator to create users', async () => {
      const response = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${coordinatorToken}`)
        .send({
          email: 'newuser2@test.com',
          password: 'Password123!',
          firstName: 'New',
          lastName: 'User',
          roleName: 'Student',
        });

      expect(response.status).toBe(201);
    });
  });

  describe('Dashboard Routing Metadata', () => {
    it('should return dashboard routes for all roles', async () => {
      const response = await request(app).get('/api/roles/dashboard-metadata');

      expect(response.status).toBe(200);
      expect(response.body.dashboardMetadata).toHaveProperty('Student', '/dashboard/student');
      expect(response.body.dashboardMetadata).toHaveProperty('Admin', '/dashboard/admin');
      expect(response.body.dashboardMetadata).toHaveProperty('Coordinator', '/dashboard/coordinator');
    });
  });

  describe('User Profile and Role Information', () => {
    it('should include role and permissions in user profile', async () => {
      const response = await request(app)
        .get('/api/auth/profile')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.role).toBe('Admin');
      expect(response.body.user.permissions).toContain('user:manage');
    });

    it('should return correct dashboard route on login', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'student@test.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(200);
      expect(response.body.user.dashboardRoute).toBe('/dashboard/student');
    });
  });

  describe('User Management Operations', () => {
    it('should allow admin to update user roles', async () => {
      const createResponse = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'updatetest@test.com',
          password: 'Password123!',
          firstName: 'Update',
          lastName: 'Test',
          roleName: 'Student',
        });

      const userId = createResponse.body.user._id;

      const updateResponse = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          roleName: 'Coordinator',
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.user.role.name).toBe('Coordinator');
    });

    it('should allow admin to deactivate users', async () => {
      const createResponse = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'deactivate@test.com',
          password: 'Password123!',
          firstName: 'Deactivate',
          lastName: 'Test',
          roleName: 'Student',
        });

      const userId = createResponse.body.user._id;

      const updateResponse = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          isActive: false,
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.user.isActive).toBe(false);
    });

    it('should generate QR code data for users', async () => {
      const createResponse = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'qrtest@test.com',
          password: 'Password123!',
          firstName: 'QR',
          lastName: 'Test',
          roleName: 'Student',
        });

      const userId = createResponse.body.user._id;

      const qrResponse = await request(app)
        .post(`/api/users/${userId}/qrcode`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(qrResponse.status).toBe(200);
      expect(qrResponse.body.qrCode).toContain('data:image/png;base64');
    });
  });
});
