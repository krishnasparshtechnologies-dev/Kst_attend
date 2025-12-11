import { User, IUser } from '../models/User';
import { Role } from '../models/Role';
import { hashPassword, verifyPassword } from '../utils/password';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';

export interface RegisterInput {
  email?: string;
  phone?: string;
  password: string;
  firstName: string;
  lastName: string;
  roleName?: string;
}

export interface LoginInput {
  email?: string;
  phone?: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email?: string;
    phone?: string;
    firstName: string;
    lastName: string;
    role: string;
    dashboardRoute: string;
    profileImage?: string;
  };
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  async register(input: RegisterInput): Promise<AuthResponse> {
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

    const roleName = input.roleName || 'Student';
    const role = await Role.findOne({ name: roleName });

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

    const populatedUser = await User.findById(user._id).populate('role');
    return this.generateAuthResponse(populatedUser!);
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    if (!input.email && !input.phone) {
      throw new Error('Either email or phone is required');
    }

    const user = await User.findOne({
      $or: [
        ...(input.email ? [{ email: input.email }] : []),
        ...(input.phone ? [{ phone: input.phone }] : []),
      ],
    }).populate('role');

    if (!user || !user.isActive) {
      throw new Error('Invalid credentials');
    }

    const isPasswordValid = await verifyPassword(user.password, input.password);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    return this.generateAuthResponse(user);
  }

  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    const decoded = verifyRefreshToken(refreshToken);

    const user = await User.findById(decoded.userId);

    if (!user || !user.refreshTokens.includes(refreshToken)) {
      throw new Error('Invalid refresh token');
    }

    const role = await Role.findById(user.role);

    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
      phone: user.phone,
      role: role!.name,
    });

    return { accessToken };
  }

  async logout(userId: string, refreshToken: string): Promise<void> {
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: refreshToken },
    });
  }

  private async generateAuthResponse(user: IUser): Promise<AuthResponse> {
    const role = user.role as any;

    const accessToken = generateAccessToken({
      userId: user._id.toString(),
      email: user.email,
      phone: user.phone,
      role: role.name,
    });

    const refreshToken = generateRefreshToken({
      userId: user._id.toString(),
      email: user.email,
      phone: user.phone,
      role: role.name,
    });

    await User.findByIdAndUpdate(user._id, {
      $push: { refreshTokens: refreshToken },
    });

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        phone: user.phone,
        firstName: user.firstName,
        lastName: user.lastName,
        role: role.name,
        dashboardRoute: role.dashboardRoute,
        profileImage: user.profileImage,
      },
      accessToken,
      refreshToken,
    };
  }
}
