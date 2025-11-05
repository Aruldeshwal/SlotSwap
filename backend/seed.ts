// backend/seed.ts

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './src/models/User';
import Event, { EventStatus } from './src/models/Event';

dotenv.config();

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI as string);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`Error connecting to database: ${(error as Error).message}`);
        process.exit(1);
    }
};

const seedData = async () => {
    await connectDB();

    try {
        console.log('--- Destroying existing data ---');
        await User.deleteMany();
        await Event.deleteMany();


    } catch (error) {
        console.error(`Error during seeding: ${(error as Error).message}`);
        process.exit(1);
    } finally {
        mongoose.disconnect();
    }
};

seedData();