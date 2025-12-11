import { Response } from 'express';
import { Role } from '../models/Role';
import { AuthRequest } from '../middleware/auth';

export const getRoles = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const roles = await Role.find().populate('permissions');

    res.status(200).json({ roles });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getRoleById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const role = await Role.findById(id).populate('permissions');

    if (!role) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }

    res.status(200).json({ role });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getDashboardMetadata = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const roles = await Role.find().select('name dashboardRoute');

    const metadata = roles.reduce((acc, role) => {
      acc[role.name] = role.dashboardRoute;
      return acc;
    }, {} as Record<string, string>);

    res.status(200).json({ dashboardMetadata: metadata });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};
