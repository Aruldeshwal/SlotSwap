// Define the Status ENUM equivalent in TypeScript
export type EventStatus = 'BUSY' | 'SWAPPABLE' | 'SWAP_PENDING';
export type SwapStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface User {
  _id: string;
  name: string;
  email: string;
}

export interface Event {
  _id: string;
  title: string;
  startTime: string;
  endTime: string;
  status: EventStatus;
  owner: string | User; // Can be ObjectId string or populated User object
  createdAt: string;
}

export interface SwapRequest {
  _id: string;
  requester: string | User | null;
  recipient: string | User | null;
  offeredSlot: Event | null;
  desiredSlot: Event | null;
  status: SwapStatus;
  createdAt: string;
}
