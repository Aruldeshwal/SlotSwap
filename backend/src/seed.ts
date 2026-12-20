import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from './models/User';
import Event, { EventStatus } from './models/Event';
import SwapRequest from './models/SwapRequest';

dotenv.config();

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI environment variable is not configured.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUri);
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
    await SwapRequest.deleteMany();
    await Event.deleteMany();
    await User.deleteMany();

    console.log('--- Creating sample users ---');
    const [alice, bob] = await User.create([
      {
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'password123',
      },
      {
        name: 'Bob Smith',
        email: 'bob@example.com',
        password: 'password123',
      },
    ]);

    const now = Date.now();
    const hour = 60 * 60 * 1000;

    console.log('--- Creating sample events ---');
    await Event.create([
      {
        title: 'Morning Shift',
        startTime: new Date(now + 24 * hour),
        endTime: new Date(now + 28 * hour),
        status: EventStatus.SWAPPABLE,
        owner: alice._id,
      },
      {
        title: 'Team Standup',
        startTime: new Date(now + 30 * hour),
        endTime: new Date(now + 31 * hour),
        status: EventStatus.BUSY,
        owner: alice._id,
      },
      {
        title: 'Afternoon Shift',
        startTime: new Date(now + 48 * hour),
        endTime: new Date(now + 52 * hour),
        status: EventStatus.SWAPPABLE,
        owner: bob._id,
      },
      {
        title: 'Client Review',
        startTime: new Date(now + 54 * hour),
        endTime: new Date(now + 55 * hour),
        status: EventStatus.BUSY,
        owner: bob._id,
      },
    ]);

    console.log('Seed data created successfully.');
  } catch (error) {
    console.error(`Error during seeding: ${(error as Error).message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedData();
