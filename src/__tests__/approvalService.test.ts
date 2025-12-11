import { approvalService } from '@/services/approvalService';
import { store } from '@/db/store';

describe('ApprovalService', () => {
  beforeEach(() => {
    store.clear();
  });

  describe('createApprovalRequest', () => {
    it('should create an approval request', () => {
      const approval = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student',
        'Leave approval'
      );

      expect(approval.id).toBeDefined();
      expect(approval.coordinatorId).toBe('coord-001');
      expect(approval.targetId).toBe('student-001');
      expect(approval.targetType).toBe('student');
      expect(approval.status).toBe('pending');
      expect(approval.reason).toBe('Leave approval');
    });
  });

  describe('approveRequest', () => {
    it('should approve a pending request', () => {
      const approval = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const approved = approvalService.approveRequest(
        approval.id,
        'coord-001'
      );

      expect(approved).toBeDefined();
      expect(approved?.status).toBe('approved');
    });

    it('should return null if coordinator does not match', () => {
      const approval = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const approved = approvalService.approveRequest(
        approval.id,
        'coord-002'
      );

      expect(approved).toBeNull();
    });

    it('should return null if approval does not exist', () => {
      const approved = approvalService.approveRequest(
        'nonexistent-id',
        'coord-001'
      );

      expect(approved).toBeNull();
    });
  });

  describe('rejectRequest', () => {
    it('should reject a pending request', () => {
      const approval = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const rejected = approvalService.rejectRequest(
        approval.id,
        'coord-001',
        'Insufficient justification'
      );

      expect(rejected).toBeDefined();
      expect(rejected?.status).toBe('rejected');
      expect(rejected?.reason).toBe('Insufficient justification');
    });

    it('should return null if coordinator does not match', () => {
      const approval = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const rejected = approvalService.rejectRequest(
        approval.id,
        'coord-002',
        'Reason'
      );

      expect(rejected).toBeNull();
    });
  });

  describe('getPendingApprovals', () => {
    it('should return only pending approvals', () => {
      const approval1 = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const approval2 = approvalService.createApprovalRequest(
        'coord-001',
        'student-002',
        'student'
      );

      approvalService.approveRequest(approval2.id, 'coord-001');

      const pending = approvalService.getPendingApprovals();

      expect(pending.length).toBe(1);
      expect(pending[0].id).toBe(approval1.id);
    });
  });

  describe('getApprovalsByCoordinator', () => {
    it('should return all approvals for a coordinator', () => {
      approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      approvalService.createApprovalRequest(
        'coord-001',
        'student-002',
        'student'
      );

      approvalService.createApprovalRequest(
        'coord-002',
        'student-003',
        'student'
      );

      const approvals = approvalService.getApprovalsByCoordinator('coord-001');

      expect(approvals.length).toBe(2);
      expect(approvals.every((a) => a.coordinatorId === 'coord-001')).toBe(true);
    });
  });

  describe('bulkApprove', () => {
    it('should approve multiple requests', () => {
      const approval1 = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const approval2 = approvalService.createApprovalRequest(
        'coord-001',
        'student-002',
        'student'
      );

      const approval3 = approvalService.createApprovalRequest(
        'coord-001',
        'student-003',
        'student'
      );

      const approvedCount = approvalService.bulkApprove(
        [approval1.id, approval2.id, approval3.id],
        'coord-001'
      );

      expect(approvedCount).toBe(3);

      const all = approvalService.getApprovalsByCoordinator('coord-001');
      expect(all.every((a) => a.status === 'approved')).toBe(true);
    });

    it('should not approve if coordinator does not match', () => {
      const approval1 = approvalService.createApprovalRequest(
        'coord-001',
        'student-001',
        'student'
      );

      const approval2 = approvalService.createApprovalRequest(
        'coord-002',
        'student-002',
        'student'
      );

      const approvedCount = approvalService.bulkApprove(
        [approval1.id, approval2.id],
        'coord-001'
      );

      expect(approvedCount).toBe(1);
    });
  });
});
