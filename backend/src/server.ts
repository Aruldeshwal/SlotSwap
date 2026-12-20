// Place exception handlers at the very top
process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'Reason:', reason);
});

import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { Server as SocketIOServer } from 'socket.io';
import http from 'http';

import authRoutes from './routes/authRoutes';
import eventRoutes from './routes/eventRoutes';
import swapRoutes from './routes/swapRoutes';
import { protect, extractBearerToken } from './middleware/auth';
import type { AuthRequest } from './middleware/auth';
import User from './models/User';

dotenv.config();

const validateEnv = () => {
  const missing: string[] = [];
  if (!process.env.MONGO_URI) missing.push('MONGO_URI');
  if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
};

// --- Database Connection ---
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI as string);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${(error as Error).message}`);
    process.exit(1);
  }
};

const getAllowedOrigins = (): string[] => {
  if (process.env.CORS_ORIGIN) {
    return process.env.CORS_ORIGIN.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }
  return ['http://localhost:5173', 'http://localhost'];
};

// --- Express App Factory ---
const appFactory = () => {
  const app = express();
  const server = http.createServer(app);
  const allowedOrigins = getAllowedOrigins();

  const io = new SocketIOServer(server, {
    path: '/socket.io',
    cors: {
      origin: allowedOrigins,
      methods: ['GET', 'POST'],
    },
  });

  // Authenticate Socket.IO connections and join the user's private notification room
  io.use(async (socket, next) => {
    try {
      const authToken =
        typeof socket.handshake.auth?.token === 'string'
          ? socket.handshake.auth.token
          : undefined;
      const headerToken =
        typeof socket.handshake.headers?.authorization === 'string'
          ? socket.handshake.headers.authorization
          : undefined;
      const queryToken =
        typeof socket.handshake.query?.token === 'string'
          ? socket.handshake.query.token
          : undefined;

      const rawToken = authToken || headerToken || queryToken;
      const token = extractBearerToken(rawToken) ?? (rawToken ? rawToken.trim() : null);

      if (!token) {
        return next(new Error('Authentication error: No token provided.'));
      }

      const secret = process.env.JWT_SECRET;
      if (!secret) {
        return next(new Error('Server configuration error: JWT_SECRET missing.'));
      }

      const decoded = jwt.verify(token, secret) as { id?: string };
      if (!decoded || typeof decoded.id !== 'string') {
        return next(new Error('Authentication error: Invalid token payload.'));
      }

      const userExists = await User.exists({ _id: decoded.id });
      if (!userExists) {
        return next(new Error('Authentication error: User not found.'));
      }

      socket.data.userId = decoded.id;
      next();
    } catch {
      next(new Error('Authentication error: Invalid token.'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string | undefined;
    if (userId) {
      socket.join(userId);
    }
  });

  // 1. Middleware
  app.use(express.json());
  app.use(
    cors(
      process.env.CORS_ORIGIN
        ? { origin: allowedOrigins }
        : undefined
    )
  );

  // 2. Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api', swapRoutes(io));

  app.get('/', (req, res) => {
    res.send('SlotSwapper API is running...');
  });

  app.get('/api/protected', protect, (req: AuthRequest, res) => {
    res.json({ message: `Access granted for user ID: ${req.user?.id}` });
  });

  // 3. 404 & Error Handlers
  app.use((req: Request, res: Response) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
  });

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ message: 'Invalid JSON payload.' });
      return;
    }
    console.error('Unhandled Express error:', err);
    res.status(500).json({ message: 'Internal server error.' });
  });

  return { app, server, io };
};

// --- Execution and Listening ---
const startServer = async () => {
  validateEnv();

  if (process.env.NODE_ENV !== 'test') {
    await connectDB();
  }

  const { server: httpServer } = appFactory();

  const PORT = process.env.PORT || 5000;
  httpServer.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default appFactory;
