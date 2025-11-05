// frontend/src/types/models.ts

// Define the Status ENUM equivalent in TypeScript
export type EventStatus = 'BUSY' | 'SWAPPABLE' | 'SWAP_PENDING' | 'SWAP_ACCEPTED';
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
  requester: string | User;
  recipient: string | User;
  offeredSlot: Event;
  desiredSlot: Event;
  status: SwapStatus;
  createdAt: string;
}