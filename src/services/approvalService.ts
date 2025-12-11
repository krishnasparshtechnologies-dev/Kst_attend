import { v4 as uuidv4 } from 'uuid';
import { CoordinatorApproval } from '@/types/attendance';
import { store } from '@/db/store';

export class ApprovalService {
  createApprovalRequest(
    coordinatorId: string,
    targetId: string,
    targetType: 'student' | 'teacher' | 'staff',
    reason?: string
  ): CoordinatorApproval {
    const approval: CoordinatorApproval = {
      id: uuidv4(),
      coordinatorId,
      targetId,
      targetType,
      date: new Date(),
      status: 'pending',
      reason,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.saveApproval(approval);
    return approval;
  }

  approveRequest(approvalId: string, coordinatorId: string): CoordinatorApproval | null {
    const approval = store.getApproval(approvalId);
    if (!approval || approval.coordinatorId !== coordinatorId) {
      return null;
    }

    approval.status = 'approved';
    approval.updatedAt = new Date();
    store.saveApproval(approval);

    return approval;
  }

  rejectRequest(
    approvalId: string,
    coordinatorId: string,
    reason: string
  ): CoordinatorApproval | null {
    const approval = store.getApproval(approvalId);
    if (!approval || approval.coordinatorId !== coordinatorId) {
      return null;
    }

    approval.status = 'rejected';
    approval.reason = reason;
    approval.updatedAt = new Date();
    store.saveApproval(approval);

    return approval;
  }

  getPendingApprovals(): CoordinatorApproval[] {
    return store.getPendingApprovals();
  }

  getApprovalsByCoordinator(coordinatorId: string): CoordinatorApproval[] {
    return store.getApprovalsByCoordinator(coordinatorId);
  }

  getApproval(approvalId: string): CoordinatorApproval | undefined {
    return store.getApproval(approvalId);
  }

  bulkApprove(approvalIds: string[], coordinatorId: string): number {
    let approvedCount = 0;

    approvalIds.forEach((id) => {
      const approval = store.getApproval(id);
      if (approval && approval.coordinatorId === coordinatorId && approval.status === 'pending') {
        approval.status = 'approved';
        approval.updatedAt = new Date();
        store.saveApproval(approval);
        approvedCount++;
      }
    });

    return approvedCount;
  }
}

export const approvalService = new ApprovalService();
