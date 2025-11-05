import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ParamsDictionary } from 'express-serve-static-core'; 
import { ParsedQs } from 'qs';

// EXPORT THIS: This custom interface extends the default Express Request type
export interface AuthRequest extends Request<ParamsDictionary, any, any, ParsedQs> {
  // Add the 'user' property which the 'protect' middleware attaches
  user?: { id: string };
}

// Update the protect function signature to use the exported type
export const protect = (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'Access Denied: No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string };
    // Attach the user ID to the request object
    req.user = { id: decoded.id };
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid Token: Authentication failed.' });
  }
};