import { Router, Request, Response } from 'express';
import { approvalService } from '@/services/approvalService';

const router = Router();

router.post('/', (req: Request, res: Response) => {
  try {
    const { coordinatorId, targetId, targetType, reason } = req.body;

    if (!coordinatorId || !targetId || !targetType) {
      return res.status(400).json({
        error:
          'coordinatorId, targetId, and targetType are required',
      });
    }

    const approval = approvalService.createApprovalRequest(
      coordinatorId,
      targetId,
      targetType,
      reason
    );

    res.status(201).json(approval);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create approval request' });
  }
});

router.get('/pending', (req: Request, res: Response) => {
  try {
    const approvals = approvalService.getPendingApprovals();
    res.json(approvals);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch pending approvals' });
  }
});

router.get('/coordinator/:coordinatorId', (req: Request, res: Response) => {
  try {
    const { coordinatorId } = req.params;
    const approvals = approvalService.getApprovalsByCoordinator(coordinatorId);
    res.json(approvals);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch approvals' });
  }
});

router.get('/:approvalId', (req: Request, res: Response) => {
  try {
    const { approvalId } = req.params;
    const approval = approvalService.getApproval(approvalId);

    if (!approval) {
      return res.status(404).json({ error: 'Approval not found' });
    }

    res.json(approval);
  } catch (error) {
    res.status(400).json({ error: 'Failed to fetch approval' });
  }
});

router.post('/:approvalId/approve', (req: Request, res: Response) => {
  try {
    const { approvalId } = req.params;
    const { coordinatorId } = req.body;

    if (!coordinatorId) {
      return res.status(400).json({ error: 'coordinatorId is required' });
    }

    const approval = approvalService.approveRequest(approvalId, coordinatorId);

    if (!approval) {
      return res.status(403).json({
        error: 'Not authorized or approval not found',
      });
    }

    res.json(approval);
  } catch (error) {
    res.status(400).json({ error: 'Failed to approve request' });
  }
});

router.post('/:approvalId/reject', (req: Request, res: Response) => {
  try {
    const { approvalId } = req.params;
    const { coordinatorId, reason } = req.body;

    if (!coordinatorId) {
      return res.status(400).json({ error: 'coordinatorId is required' });
    }

    const approval = approvalService.rejectRequest(
      approvalId,
      coordinatorId,
      reason || 'No reason provided'
    );

    if (!approval) {
      return res.status(403).json({
        error: 'Not authorized or approval not found',
      });
    }

    res.json(approval);
  } catch (error) {
    res.status(400).json({ error: 'Failed to reject request' });
  }
});

router.post('/bulk/approve', (req: Request, res: Response) => {
  try {
    const { coordinatorId, approvalIds } = req.body;

    if (!coordinatorId || !Array.isArray(approvalIds)) {
      return res.status(400).json({
        error: 'coordinatorId and approvalIds array are required',
      });
    }

    const approvedCount = approvalService.bulkApprove(approvalIds, coordinatorId);

    res.json({ approvedCount });
  } catch (error) {
    res.status(400).json({ error: 'Failed to bulk approve requests' });
  }
});

export default router;
