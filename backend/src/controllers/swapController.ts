import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';
import Event, { EventStatus } from '../models/Event';
import SwapRequest, { SwapStatus } from '../models/SwapRequest';
import type { ISwapRequest } from '../models/SwapRequest';
import { Server as SocketIOServer } from 'socket.io';
import mongoose from 'mongoose';
import { findOverlappingEvent } from '../utils/eventOverlap';

class HttpError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const isStandaloneTransactionError = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: number; message?: string };
  return (
    err.code === 20 ||
    (typeof err.message === 'string' &&
      err.message.includes('Transaction numbers are only allowed on a replica set member or mongos'))
  );
};

async function runWithOptionalTransaction<T>(
  work: (session: mongoose.ClientSession | null) => Promise<T>
): Promise<T> {
  const session = await mongoose.startSession();
  try {
    let result!: T;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    if (isStandaloneTransactionError(error)) {
      return await work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

const unlockPendingSlots = async (
  slotIds: mongoose.Types.ObjectId[],
  session: mongoose.ClientSession | null
): Promise<void> => {
  const query = Event.updateMany(
    { _id: { $in: slotIds }, status: EventStatus.SWAP_PENDING },
    { $set: { status: EventStatus.SWAPPABLE } }
  );
  if (session) {
    query.session(session);
  }
  await query;
};

// @desc    Get all swappable slots from other users
// @route   GET /api/swappable-slots
// @access  Private
export const getSwappableSlots = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    const swappableSlots = await Event.find({
      status: EventStatus.SWAPPABLE,
      owner: { $ne: userId },
    })
      .populate('owner', 'name email')
      .sort('startTime');

    res.json(swappableSlots);
  } catch (error) {
    console.error(`Swappable slots error: ${error}`);
    res.status(500).json({ message: 'Server error retrieving the marketplace slots.' });
  }
};

// @desc    Create a new swap request
// @route   POST /api/swap-request
// @access  Private
export const createSwapRequest = async (req: AuthRequest, res: Response, io: SocketIOServer): Promise<void> => {
  try {
    const { mySlotId, theirSlotId } = (req.body ?? {}) as Record<string, unknown>;
    const requesterId = req.user!.id;

    if (typeof mySlotId !== 'string' || typeof theirSlotId !== 'string' || !mySlotId || !theirSlotId) {
      res.status(400).json({ message: 'Both the offered slot ID and the desired slot ID are requisite.' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(mySlotId) || !mongoose.Types.ObjectId.isValid(theirSlotId)) {
      res.status(400).json({ message: 'Invalid slot ID format.' });
      return;
    }

    if (mySlotId === theirSlotId) {
      res.status(400).json({ message: 'You cannot request to swap a slot with itself.' });
      return;
    }

    const { swapRequest, recipientId } = await runWithOptionalTransaction(async (session) => {
      const mySlotQuery = Event.findById(mySlotId);
      const theirSlotQuery = Event.findById(theirSlotId);
      if (session) {
        mySlotQuery.session(session);
        theirSlotQuery.session(session);
      }

      const [mySlot, theirSlot] = await Promise.all([mySlotQuery, theirSlotQuery]);

      if (!mySlot || !theirSlot) {
        throw new HttpError(404, 'One or both slots were not found.');
      }

      if (mySlot.owner.toString() !== requesterId) {
        throw new HttpError(403, 'The offered slot does not belong to the requester.');
      }
      if (theirSlot.owner.toString() === requesterId) {
        throw new HttpError(400, 'You cannot request to swap for your own slot.');
      }
      if (mySlot.status !== EventStatus.SWAPPABLE || theirSlot.status !== EventStatus.SWAPPABLE) {
        throw new HttpError(400, 'One or both slots are not currently marked as SWAPPABLE.');
      }

      const lockedMySlot = await Event.findOneAndUpdate(
        { _id: mySlotId, owner: requesterId, status: EventStatus.SWAPPABLE },
        { $set: { status: EventStatus.SWAP_PENDING } },
        { new: true, session: session ?? undefined }
      );
      if (!lockedMySlot) {
        throw new HttpError(409, 'The offered slot is no longer available for swapping.');
      }

      const lockedTheirSlot = await Event.findOneAndUpdate(
        { _id: theirSlotId, owner: { $ne: requesterId }, status: EventStatus.SWAPPABLE },
        { $set: { status: EventStatus.SWAP_PENDING } },
        { new: true, session: session ?? undefined }
      );
      if (!lockedTheirSlot) {
        if (!session) {
          await Event.updateOne(
            { _id: mySlotId, status: EventStatus.SWAP_PENDING },
            { $set: { status: EventStatus.SWAPPABLE } }
          );
        }
        throw new HttpError(409, 'The desired slot is no longer available for swapping.');
      }

      const newRequest: ISwapRequest = new SwapRequest({
        requester: requesterId,
        recipient: lockedTheirSlot.owner,
        offeredSlot: mySlotId,
        desiredSlot: theirSlotId,
        status: SwapStatus.PENDING,
      });

      try {
        await newRequest.save(session ? { session } : undefined);
      } catch (saveError) {
        if (!session) {
          await unlockPendingSlots([lockedMySlot._id as mongoose.Types.ObjectId, lockedTheirSlot._id as mongoose.Types.ObjectId], null);
        }
        throw saveError;
      }

      return {
        swapRequest: newRequest,
        recipientId: lockedTheirSlot.owner.toString(),
      };
    });

    io.to(recipientId).emit('newSwapRequest', {
      message: 'You have received a new swap offer!',
      requestId: swapRequest._id,
    });

    res.status(201).json({
      message: 'Swap request successfully sent and slots reserved.',
      request: swapRequest,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error(`Swap request error: ${error}`);
    res.status(500).json({ message: 'Server error during swap request initiation.' });
  }
};

// @desc    Respond to an incoming swap request (Accept or Reject)
// @route   POST /api/swap-response/:requestId
// @access  Private (Only the recipient can respond)
export const respondToSwapRequest = async (req: AuthRequest, res: Response, io: SocketIOServer): Promise<void> => {
  try {
    const { requestId } = req.params;
    const { accepted } = (req.body ?? {}) as Record<string, unknown>;
    const recipientId = req.user!.id;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      res.status(400).json({ message: 'Invalid swap request ID format.' });
      return;
    }

    if (typeof accepted !== 'boolean') {
      res.status(400).json({ message: 'The "accepted" field is required and must be a boolean.' });
      return;
    }

    const result = await runWithOptionalTransaction(async (session) => {
      const requestQuery = SwapRequest.findById(requestId);
      if (session) requestQuery.session(session);
      const swapRequest = await requestQuery;

      if (!swapRequest) {
        throw new HttpError(404, 'Swap request not found.');
      }

      if (swapRequest.recipient.toString() !== recipientId) {
        throw new HttpError(403, 'Forbidden: You are not the designated recipient for this request.');
      }

      if (swapRequest.status !== SwapStatus.PENDING) {
        throw new HttpError(400, `Cannot respond: Request is already ${swapRequest.status}.`);
      }

      const offeredQuery = Event.findById(swapRequest.offeredSlot);
      const desiredQuery = Event.findById(swapRequest.desiredSlot);
      if (session) {
        offeredQuery.session(session);
        desiredQuery.session(session);
      }
      const [offeredSlot, desiredSlot] = await Promise.all([offeredQuery, desiredQuery]);

      if (!offeredSlot || !desiredSlot) {
        const existingIds = [offeredSlot?._id, desiredSlot?._id].filter(
          (id): id is mongoose.Types.ObjectId => Boolean(id)
        );
        if (existingIds.length > 0) {
          await unlockPendingSlots(existingIds, session);
        }
        swapRequest.status = SwapStatus.REJECTED;
        await swapRequest.save(session ? { session } : undefined);
        return {
          statusCode: 400,
          message: 'Data Inconsistency: One of the linked slots is missing. Request rejected.',
          eventName: null as string | null,
          requesterId: swapRequest.requester.toString(),
          requestId: swapRequest._id,
        };
      }

      if (
        offeredSlot.status !== EventStatus.SWAP_PENDING ||
        desiredSlot.status !== EventStatus.SWAP_PENDING ||
        !offeredSlot.owner.equals(swapRequest.requester) ||
        !desiredSlot.owner.equals(swapRequest.recipient)
      ) {
        await unlockPendingSlots(
          [offeredSlot._id as mongoose.Types.ObjectId, desiredSlot._id as mongoose.Types.ObjectId],
          session
        );
        swapRequest.status = SwapStatus.REJECTED;
        await swapRequest.save(session ? { session } : undefined);
        return {
          statusCode: 400,
          message: 'Transaction Integrity Error: Slots were not in a valid pending state. Request rejected.',
          eventName: null as string | null,
          requesterId: swapRequest.requester.toString(),
          requestId: swapRequest._id,
        };
      }

      if (accepted) {
        const requesterOwnerId = offeredSlot.owner;
        const recipientOwnerId = desiredSlot.owner;

        const [recipientOverlap, requesterOverlap] = await Promise.all([
          findOverlappingEvent({
            ownerId: recipientOwnerId,
            startTime: offeredSlot.startTime,
            endTime: offeredSlot.endTime,
            excludeEventIds: [desiredSlot._id as mongoose.Types.ObjectId],
            session,
          }),
          findOverlappingEvent({
            ownerId: requesterOwnerId,
            startTime: desiredSlot.startTime,
            endTime: desiredSlot.endTime,
            excludeEventIds: [offeredSlot._id as mongoose.Types.ObjectId],
            session,
          }),
        ]);

        if (recipientOverlap || requesterOverlap) {
          throw new HttpError(
            409,
            'Cannot complete swap: one of the slots overlaps with an existing event on the receiving calendar.'
          );
        }

        offeredSlot.owner = recipientOwnerId;
        desiredSlot.owner = requesterOwnerId;
        offeredSlot.status = EventStatus.BUSY;
        desiredSlot.status = EventStatus.BUSY;
        swapRequest.status = SwapStatus.ACCEPTED;

        await offeredSlot.save(session ? { session } : undefined);
        await desiredSlot.save(session ? { session } : undefined);
        await swapRequest.save(session ? { session } : undefined);

        return {
          statusCode: 200,
          message: 'Swap successfully executed and calendars updated.',
          eventName: 'swapAccepted',
          requesterId: swapRequest.requester.toString(),
          requestId: swapRequest._id,
        };
      } else {
        offeredSlot.status = EventStatus.SWAPPABLE;
        desiredSlot.status = EventStatus.SWAPPABLE;
        swapRequest.status = SwapStatus.REJECTED;

        await offeredSlot.save(session ? { session } : undefined);
        await desiredSlot.save(session ? { session } : undefined);
        await swapRequest.save(session ? { session } : undefined);

        return {
          statusCode: 200,
          message: 'Swap request rejected and slots made available again.',
          eventName: 'swapRejected',
          requesterId: swapRequest.requester.toString(),
          requestId: swapRequest._id,
        };
      }
    });

    if (result.eventName === 'swapAccepted') {
      io.to(result.requesterId).emit('swapAccepted', {
        message: 'Your swap request was accepted!',
        requestId: result.requestId,
      });
    } else if (result.eventName === 'swapRejected') {
      io.to(result.requesterId).emit('swapRejected', {
        message: 'Your swap request was rejected.',
        requestId: result.requestId,
      });
    }

    res.status(result.statusCode).json({ message: result.message });
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error(`Swap response error: ${error}`);
    res.status(500).json({ message: 'Server error during swap response processing. Transaction aborted.' });
  }
};

// @desc    Cancel an outgoing pending swap request
// @route   POST /api/swap-request/:requestId/cancel (and DELETE /api/swap-request/:requestId)
// @access  Private (Only the requester can cancel)
export const cancelSwapRequest = async (req: AuthRequest, res: Response, io: SocketIOServer): Promise<void> => {
  try {
    const { requestId } = req.params;
    const requesterId = req.user!.id;

    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      res.status(400).json({ message: 'Invalid swap request ID format.' });
      return;
    }

    const { swapRequest, recipientId } = await runWithOptionalTransaction(async (session) => {
      const requestQuery = SwapRequest.findById(requestId);
      if (session) requestQuery.session(session);
      const swapRequest = await requestQuery;

      if (!swapRequest) {
        throw new HttpError(404, 'Swap request not found.');
      }

      if (swapRequest.requester.toString() !== requesterId) {
        throw new HttpError(403, 'Forbidden: Only the requester can cancel this swap request.');
      }

      if (swapRequest.status !== SwapStatus.PENDING) {
        throw new HttpError(400, `Cannot cancel: Request is already ${swapRequest.status}.`);
      }

      await unlockPendingSlots([swapRequest.offeredSlot, swapRequest.desiredSlot], session);
      swapRequest.status = SwapStatus.CANCELLED;
      await swapRequest.save(session ? { session } : undefined);

      return {
        swapRequest,
        recipientId: swapRequest.recipient.toString(),
      };
    });

    io.to(recipientId).emit('swapCancelled', {
      message: 'An incoming swap request was cancelled.',
      requestId: swapRequest._id,
    });

    res.json({
      message: 'Swap request cancelled and slots made available again.',
      request: swapRequest,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      res.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error(`Swap cancellation error: ${error}`);
    res.status(500).json({ message: 'Server error during swap cancellation.' });
  }
};

// @desc    Get all incoming swap requests (where I am the recipient)
// @route   GET /api/swap-requests/incoming
// @access  Private
export const getIncomingRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const incoming = await SwapRequest.find({
      recipient: req.user!.id,
      status: SwapStatus.PENDING,
    })
      .populate('offeredSlot')
      .populate('desiredSlot')
      .populate('requester', 'name email')
      .sort('-createdAt');

    res.json(incoming);
  } catch (error) {
    console.error(`Incoming swap requests error: ${error}`);
    res.status(500).json({ message: 'Server error retrieving incoming swap requests.' });
  }
};

// @desc    Get all outgoing swap requests (where I am the requester)
// @route   GET /api/swap-requests/outgoing
// @access  Private
export const getOutgoingRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const outgoing = await SwapRequest.find({
      requester: req.user!.id,
    })
      .populate('offeredSlot')
      .populate('desiredSlot')
      .populate('recipient', 'name email')
      .sort('-createdAt');

    res.json(outgoing);
  } catch (error) {
    console.error(`Outgoing swap requests error: ${error}`);
    res.status(500).json({ message: 'Server error retrieving outgoing swap requests.' });
  }
};
