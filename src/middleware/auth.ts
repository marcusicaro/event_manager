import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '../types/event';

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  const expectedToken = process.env.ADMIN_TOKEN || 'admin-token-123';

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const errorResponse: ErrorResponse = {
      error: {
        code: 'UNAUTHORIZED',
        message: 'Missing or invalid authorization header'
      }
    };
    res.status(401).json(errorResponse);
    return;
  }

  const token = authHeader.substring(7);
  if (token !== expectedToken) {
    const errorResponse: ErrorResponse = {
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid token'
      }
    };
    res.status(401).json(errorResponse);
    return;
  }

  next();
};