import { Response } from 'express';
import { UserService } from '../services/userService';
import { AuthRequest } from '../middleware/auth';

const userService = new UserService();

export const getUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role, isActive } = req.query;

    const filters: any = {};
    if (role) filters.role = role as string;
    if (isActive !== undefined) filters.isActive = isActive === 'true';

    const users = await userService.getUsers(filters);

    res.status(200).json({ users });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await userService.getUserById(id);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json({ user });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const createUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, phone, password, firstName, lastName, roleName } = req.body;

    if (!email && !phone) {
      res.status(400).json({ error: 'Either email or phone is required' });
      return;
    }

    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long' });
      return;
    }

    if (!firstName || !lastName || !roleName) {
      res.status(400).json({ error: 'First name, last name, and role are required' });
      return;
    }

    const user = await userService.createUser({
      email,
      phone,
      password,
      firstName,
      lastName,
      roleName,
    });

    res.status(201).json({ user });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { email, phone, firstName, lastName, roleName, isActive, mfaEnabled } = req.body;

    const user = await userService.updateUser(id, {
      email,
      phone,
      firstName,
      lastName,
      roleName,
      isActive,
      mfaEnabled,
    });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json({ user });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const deleteUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await userService.deleteUser(id);

    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const uploadProfileImage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const imagePath = `/uploads/${req.file.filename}`;
    const user = await userService.updateProfileImage(id, imagePath);

    res.status(200).json({ user, imagePath });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};

export const regenerateQRCode = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const qrCode = await userService.regenerateQRCode(id);

    res.status(200).json({ qrCode });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
};
