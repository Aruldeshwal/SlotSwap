import { Schema, model, Document, Types } from 'mongoose';

export enum SwapStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export interface ISwapRequest extends Document {
  requester: Types.ObjectId; // The user initiating the request
  recipient: Types.ObjectId; // The user who owns the desired slot
  offeredSlot: Types.ObjectId; // The slot the requester is giving up (mySlotId)
  desiredSlot: Types.ObjectId; // The slot the recipient owns (theirSlotId)
  status: SwapStatus;
}

const SwapRequestSchema = new Schema<ISwapRequest>({
  requester: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  offeredSlot: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  desiredSlot: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  status: {
    type: String,
    enum: Object.values(SwapStatus),
    default: SwapStatus.PENDING,
    required: true,
  },
}, { timestamps: true });

export default model<ISwapRequest>('SwapRequest', SwapRequestSchema);