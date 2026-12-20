import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ParamsDictionary } from 'express-serve-static-core';
import { ParsedQs } from 'qs';
import User from '../models/User';

// Custom interface extending the default Express Request type
export interface AuthRequest extends Request<ParamsDictionary, any, any, ParsedQs> {
  user?: { id: string };
}

export const extractBearerToken = (authHeader?: string): string | null => {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const match = authHeader.trim().match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
};

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const token = extractBearerToken(req.header('Authorization'));

  if (!token) {
    res.status(401).json({ message: 'Access Denied: No token provided.' });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error('Authentication configuration error: JWT_SECRET is not set.');
    res.status(500).json({ message: 'Server configuration error.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as { id?: string };
    if (!decoded || typeof decoded.id !== 'string') {
      res.status(401).json({ message: 'Invalid Token: Authentication failed.' });
      return;
    }

    const userExists = await User.exists({ _id: decoded.id });
    if (!userExists) {
      res.status(401).json({ message: 'Invalid Token: User no longer exists.' });
      return;
    }

    req.user = { id: decoded.id };
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Invalid Token: Authentication failed.' });
      return;
    }
    console.error(`Authentication error: ${error}`);
    res.status(500).json({ message: 'Server error during authentication.' });
  }
};
