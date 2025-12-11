import jwt from 'jsonwebtoken';

export interface TokenPayload {
  userId: string;
  email?: string;
  phone?: string;
  role: string;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  const secret = process.env.JWT_ACCESS_SECRET || 'access-secret';
  const expiresIn = process.env.JWT_ACCESS_EXPIRY || '15m';
  
  return jwt.sign(payload, secret, { expiresIn } as any);
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  const secret = process.env.JWT_REFRESH_SECRET || 'refresh-secret';
  const expiresIn = process.env.JWT_REFRESH_EXPIRY || '7d';
  
  return jwt.sign(payload, secret, { expiresIn } as any);
};

export const verifyAccessToken = (token: string): TokenPayload => {
  const secret = process.env.JWT_ACCESS_SECRET || 'access-secret';
  return jwt.verify(token, secret) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  const secret = process.env.JWT_REFRESH_SECRET || 'refresh-secret';
  return jwt.verify(token, secret) as TokenPayload;
};
