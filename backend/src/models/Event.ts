import { Schema, model, Document, Types } from 'mongoose';

// Define the Status ENUM: **Very distinct vocabulary for clarity**
export enum EventStatus {
  BUSY = 'BUSY',
  SWAPPABLE = 'SWAPPABLE',
  SWAP_PENDING = 'SWAP_PENDING',
}

// TypeScript Interface
export interface IEvent extends Document {
  title: string;
  startTime: Date;
  endTime: Date;
  status: EventStatus;
  owner: Types.ObjectId; // A link to the User model
}

// Mongoose Schema
const EventSchema = new Schema<IEvent>({
  title: { type: String, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  status: {
    type: String,
    enum: Object.values(EventStatus),
    default: EventStatus.BUSY,
    required: true,
  },
  owner: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, { timestamps: true });

export default model<IEvent>('Event', EventSchema);