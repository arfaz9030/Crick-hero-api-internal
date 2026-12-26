import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { User } from './types.js';

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  return runtimeFallbackSecret;
}

function getExpiryMinutes(): number {
  const parsed = Number.parseInt(process.env.JWT_EXPIRY_MINUTES ?? '1440', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1440;
}

export interface JwtClaims {
  sub: string;
  userId: number;
  iat?: number;
  exp?: number;
}

export function generateToken(user: User): string {
  const expiresInSeconds = getExpiryMinutes() * 60;
  return jwt.sign(
    {
      userId: user.id,
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      subject: user.mobileNumber,
      expiresIn: expiresInSeconds,
    }
  );
}

export function verifyToken(token: string): JwtClaims | null {
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    if (typeof decoded === 'object' && decoded !== null && typeof decoded.sub === 'string') {
      const rawUserId = (decoded as Record<string, unknown>).userId;
      const userId = typeof rawUserId === 'number' ? rawUserId : Number(rawUserId);
      if (!Number.isFinite(userId)) {
        return null;
      }
      return {
        sub: decoded.sub,
        userId,
        iat: typeof decoded.iat === 'number' ? decoded.iat : undefined,
        exp: typeof decoded.exp === 'number' ? decoded.exp : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}
