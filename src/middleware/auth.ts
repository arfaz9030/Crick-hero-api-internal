import type { NextFunction, Request, Response } from 'express';
import { verifyToken } from '../jwt.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: number;
    mobileNumber: string;
  };
}

export function authenticateJwt(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendUnauthorized(req, res);
    return;
  }

  const token = authHeader.slice(7).trim();
  const claims = verifyToken(token);

  if (!claims) {
    sendUnauthorized(req, res);
    return;
  }

  req.user = {
    userId: claims.userId,
    mobileNumber: claims.sub,
  };

  next();
}

function sendUnauthorized(req: Request, res: Response): void {
  res.status(401).json({
    timestamp: new Date().toISOString(),
    status: 401,
    error: 'Unauthorized',
    message: 'Authentication required',
    path: req.originalUrl,
  });
}
