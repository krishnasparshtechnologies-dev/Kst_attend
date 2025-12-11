import { User, IUser } from '../models/User';
import { Role } from '../models/Role';
import { hashPassword } from '../utils/password';
import { generateQRCode } from '../utils/qrcode';

export interface CreateUserInput {
  email?: string;
  phone?: string;
  password: string;
  firstName: string;
  lastName: string;
  roleName: string;
}

export interface UpdateUserInput {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  roleName?: string;
  isActive?: boolean;
  mfaEnabled?: boolean;
}

export class UserService {
  async getUsers(filters?: { role?: string; isActive?: boolean }): Promise<IUser[]> {
    const query: any = {};

    if (filters?.isActive !== undefined) {
      query.isActive = filters.isActive;
    }

    if (filters?.role) {
      const role = await Role.findOne({ name: filters.role });
      if (role) {
        query.role = role._id;
      }
    }

    return await User.find(query)
      .populate('role')
      .select('-password -refreshTokens -mfaSecret')
      .sort({ createdAt: -1 });
  }

  async getUserById(userId: string): Promise<IUser | null> {
    return await User.findById(userId)
      .populate({
        path: 'role',
        populate: { path: 'permissions' },
      })
      .select('-password -refreshTokens -mfaSecret');
  }

  async createUser(input: CreateUserInput): Promise<IUser> {
    if (!input.email && !input.phone) {
      throw new Error('Either email or phone is required');
    }

    const existingUser = await User.findOne({
      $or: [
        ...(input.email ? [{ email: input.email }] : []),
        ...(input.phone ? [{ phone: input.phone }] : []),
      ],
    });

    if (existingUser) {
      throw new Error('User already exists with this email or phone');
    }

    const role = await Role.findOne({ name: input.roleName });

    if (!role) {
      throw new Error('Role not found');
    }

    const hashedPassword = await hashPassword(input.password);

    const user = await User.create({
      email: input.email,
      phone: input.phone,
      password: hashedPassword,
      firstName: input.firstName,
      lastName: input.lastName,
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

    return (await this.getUserById(user._id.toString()))!;
  }

  async updateUser(userId: string, input: UpdateUserInput): Promise<IUser | null> {
    const updateData: any = {};

    if (input.email) updateData.email = input.email;
    if (input.phone) updateData.phone = input.phone;
    if (input.firstName) updateData.firstName = input.firstName;
    if (input.lastName) updateData.lastName = input.lastName;
    if (input.isActive !== undefined) updateData.isActive = input.isActive;
    if (input.mfaEnabled !== undefined) updateData.mfaEnabled = input.mfaEnabled;

    if (input.roleName) {
      const role = await Role.findOne({ name: input.roleName });
      if (!role) {
        throw new Error('Role not found');
      }
      updateData.role = role._id;
    }

    await User.findByIdAndUpdate(userId, updateData);

    return await this.getUserById(userId);
  }

  async deleteUser(userId: string): Promise<void> {
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }

    await User.findByIdAndDelete(userId);
  }

  async updateProfileImage(userId: string, imagePath: string): Promise<IUser | null> {
    await User.findByIdAndUpdate(userId, { profileImage: imagePath });
    return await this.getUserById(userId);
  }

  async regenerateQRCode(userId: string): Promise<string> {
    const user = await User.findById(userId).populate('role');

    if (!user) {
      throw new Error('User not found');
    }

    const role = user.role as any;

    const qrData = JSON.stringify({
      id: user._id.toString(),
      name: `${user.firstName} ${user.lastName}`,
      role: role.name,
    });

    const qrCode = await generateQRCode(qrData);

    user.qrCodeData = qrCode;
    await user.save();

    return qrCode;
  }
}
