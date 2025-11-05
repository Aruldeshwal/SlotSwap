// backend/src/server.ts (CONCLUDING FIX: Final Attempt)

// Place exception handlers at the very top
process.on('uncaughtException', (err) => {
    console.error('💥 Uncaught Exception:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('🚨 Unhandled Rejection at:', promise, 'Reason:', reason);
});

import express from 'express';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import http from 'http'; 


import authRoutes from './routes/authRoutes'; 
import eventRoutes from './routes/eventRoutes'; 
import swapRoutes from './routes/swapRoutes'; 
import { protect } from './middleware/auth';
import type { AuthRequest } from './middleware/auth'; // Use type import


dotenv.config();

// --- Database Connection ---
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI as string);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${(error as Error).message}`);
    process.exit(1);
  }
};

// --- Express App Factory ---
const appFactory = () => {
    const app = express();
    const server = http.createServer(app);

    const io = new SocketIOServer(server, {
        path: '/socket.io', 
        cors: {
            origin: ['http://localhost:5173', 'http://localhost'],
            methods: ['GET', 'POST'],
        },
    });

    // Socket Auth and other io middleware remain the same...

    // 1. Middleware: CRITICAL - MUST COME FIRST
    app.use(express.json()); 
    app.use(cors()); 

    // 2. Routes
    app.use('/api/auth', authRoutes); 
    app.use('/api/events', eventRoutes); 
    app.use('/api', swapRoutes(io));

    app.get('/', (req, res) => { res.send('SlotSwapper API is running...'); });
    
    app.get('/api/protected', protect, (req: AuthRequest, res) => {
        res.json({ message: `Access granted for user ID: ${req.user?.id}` }); 
    });

    return { app, server, io };
};


// --- Execution and Listening ---
const startServer = async () => {
    // 1. Wait for database connection (in dev/prod mode)
    if (process.env.NODE_ENV !== 'test') {
        await connectDB(); 
    }
    
    // 2. Initialize app and server components
    const { server: httpServer } = appFactory(); 
    
    // 3. Listen
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => console.log(`Server is **propelling** on port ${PORT}`));
};


// CRITICAL: Only run server startup logic if not in test runner
if (process.env.NODE_ENV !== 'test') {
    startServer();
}

// Export the factory for testing frameworks
export default appFactory;