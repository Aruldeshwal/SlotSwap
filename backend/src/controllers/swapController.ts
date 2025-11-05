import type { Response } from 'express';
import type { AuthRequest } from '../middleware/auth';
import Event, { EventStatus } from '../models/Event';
import type { IEvent } from '../models/Event';
import SwapRequest, { SwapStatus } from '../models/SwapRequest';
import type { ISwapRequest } from '../models/SwapRequest';
import User from '../models/User';
import { Server as SocketIOServer } from 'socket.io'; // NEW IMPORT
import mongoose from 'mongoose'; // Needed for transactions (Bonus)

// @desc    Get all swappable slots from other users
// @route   GET /api/swappable-slots
// @access  Private
export const getSwappableSlots = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;

    // Retrieve all events that are SWAPPABLE AND NOT owned by the logged-in user
    const swappableSlots = await Event.find({
      status: EventStatus.SWAPPABLE,
      owner: { $ne: userId } // $ne = Not Equal (Excludes the user's own slots)
    })
    // CRITICAL FIX: Ensure the owner field is fully populated from the User collection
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
  const { mySlotId, theirSlotId } = req.body;
  const requesterId = req.user!.id;

  if (!mySlotId || !theirSlotId) {
    res.status(400).json({ message: 'Both the offered slot ID and the desired slot ID are requisite.' });
    return;
  }
  
  // Start Mongoose session for Transactional Integrity (Bonus Feature Preparation)
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 1. Verify and Fetch Slots
    const mySlot = await Event.findById(mySlotId).session(session);
    const theirSlot = await Event.findById(theirSlotId).session(session);

    if (!mySlot || !theirSlot) {
      await session.abortTransaction();
      session.endSession();
      res.status(404).json({ message: 'One or both slots were not found.' });
      return;
    }

    // 2. Critical Verification Checks
    if (mySlot.owner.toString() !== requesterId) {
      await session.abortTransaction();
      session.endSession();
      res.status(403).json({ message: 'The offered slot does not belong to the requester.' });
      return;
    }
    if (theirSlot.owner.toString() === requesterId) {
      await session.abortTransaction();
      session.endSession();
      res.status(400).json({ message: 'You cannot request to swap for your own slot.' });
      return;
    }
    if (mySlot.status !== EventStatus.SWAPPABLE || theirSlot.status !== EventStatus.SWAPPABLE) {
      await session.abortTransaction();
      session.endSession();
      res.status(400).json({ message: 'One or both slots are not currently marked as SWAPPABLE.' });
      return;
    }
    
    // 3. Create the Request & Update Slot Status
    const swapRequest: ISwapRequest = new SwapRequest({
      requester: requesterId,
      recipient: theirSlot.owner, // The owner of the desired slot
      offeredSlot: mySlotId,
      desiredSlot: theirSlotId,
      status: SwapStatus.PENDING,
    });
    
    // Update statuses to prevent double-booking/offering (LOCKING)
    mySlot.status = EventStatus.SWAP_PENDING;
    theirSlot.status = EventStatus.SWAP_PENDING;
    
    await swapRequest.save({ session });
    await mySlot.save({ session });
    await theirSlot.save({ session });
    
    // Success: Commit the transaction
    await session.commitTransaction();
    session.endSession();

    // --- REAL-TIME NOTIFICATION (BONUS) ---
    io.to(theirSlot.owner.toString()).emit('newSwapRequest', { 
        message: 'You have received a new swap offer!',
        requestId: swapRequest._id
    });
    
    res.status(201).json({ 
      message: 'Swap request successfully **disseminated** and slots reserved.', 
      request: swapRequest 
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    console.error(`Swap request error: ${error}`);
    res.status(500).json({ message: 'Server error during swap request initiation.' });
  }
};

// @desc    Respond to an incoming swap request (Accept or Reject)
// @route   POST /api/swap-response/:requestId
// @access  Private (Only the recipient can respond)
export const respondToSwapRequest = async (req: AuthRequest, res: Response, io: SocketIOServer): Promise<void> => {
  const { requestId } = req.params;
  const { accepted } = req.body;
  const recipientId = req.user!.id;

  // Start Mongoose session for Transactional Integrity
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const swapRequest = await SwapRequest.findById(requestId).session(session);

    if (!swapRequest) {
      await session.abortTransaction();
      session.endSession();
      res.status(404).json({ message: 'Swap request not found.' });
      return;
    }

    // 1. Authorization Check
    if (swapRequest.recipient.toString() !== recipientId) {
      await session.abortTransaction();
      session.endSession();
      res.status(403).json({ message: 'Forbidden: You are not the **designated** recipient for this request.' });
      return;
    }
    if (swapRequest.status !== SwapStatus.PENDING) {
      await session.abortTransaction();
      session.endSession();
      res.status(400).json({ message: `Cannot respond: Request is already ${swapRequest.status}.` });
      return;
    }

    // 2. Fetch the two involved slots
    const offeredSlot = await Event.findById(swapRequest.offeredSlot).session(session); // Requester's slot
    const desiredSlot = await Event.findById(swapRequest.desiredSlot).session(session); // Recipient's slot

    if (!offeredSlot || !desiredSlot) {
      // Data inconsistency: A linked slot is missing. Clean up the request status.
      swapRequest.status = SwapStatus.REJECTED;
      await swapRequest.save({ session });
      await session.commitTransaction();
      session.endSession();
      res.status(400).json({ message: 'Data Inconsistency: One of the linked slots is missing. Request rejected.' });
      return;
    }
    
    // Ensure both slots are in the PENDING state (double check integrity)
    if (offeredSlot.status !== EventStatus.SWAP_PENDING || desiredSlot.status !== EventStatus.SWAP_PENDING) {
        // We can't proceed because the lock state is broken. Reset the request.
        swapRequest.status = SwapStatus.REJECTED;
        await swapRequest.save({ session });
        await session.commitTransaction();
        session.endSession();
        res.status(400).json({ message: 'Transaction Integrity Error: Slots were not in the pending state.' });
        return;
    }


    if (accepted) {
      // --- ACCEPTANCE: The Atomic Swap ---
      
      // Store current owners to prevent cross-ownership errors later (though checks should prevent it)
      const requesterOwnerId = offeredSlot.owner; // Should be the original requester
      const recipientOwnerId = desiredSlot.owner; // Should be the original recipient (req.user!.id)
      
      // 3. Swap the Owners (THE CORE ACTION)
      offeredSlot.owner = recipientOwnerId; // The requester's slot now belongs to the recipient
      desiredSlot.owner = requesterOwnerId; // The recipient's slot now belongs to the requester

      // 4. Update Statuses to reflect the final state
      offeredSlot.status = EventStatus.BUSY;
      desiredSlot.status = EventStatus.BUSY;
      swapRequest.status = SwapStatus.ACCEPTED;
      
      await offeredSlot.save({ session });
      await desiredSlot.save({ session });
      await swapRequest.save({ session });

      
      await session.commitTransaction();
      session.endSession();

      io.to(swapRequest.requester.toString()).emit('swapAccepted', { 
            message: 'Your swap request was accepted!',
            requestId: swapRequest._id
        });

      res.json({ message: 'Swap successfully **executed** and calendars updated.' });

    } else {
      // --- REJECTION: The Reversion ---
      
      // Reset the slots back to SWAPPABLE
      offeredSlot.status = EventStatus.SWAPPABLE;
      desiredSlot.status = EventStatus.SWAPPABLE;
      swapRequest.status = SwapStatus.REJECTED;
      
      await offeredSlot.save({ session });
      await desiredSlot.save({ session });
      await swapRequest.save({ session });

      await session.commitTransaction();
      session.endSession();
      
      // --- REAL-TIME NOTIFICATION (BONUS) ---
        io.to(swapRequest.requester.toString()).emit('swapRejected', { 
            message: 'Your swap request was rejected.',
            requestId: swapRequest._id
        });
      
      res.json({ message: 'Swap request **repudiated** and slots made available again.' });
    }

  } catch (error) {
    // If ANY error occurs, abort the entire transaction to prevent partial updates.
    await session.abortTransaction();
    session.endSession();
    console.error(`Swap response error: ${error}`);
    res.status(500).json({ message: 'Server error during swap response processing. Transaction aborted.' });
  }
};


// @desc    Get all incoming swap requests (where I am the recipient)
// @route   GET /api/swap-requests/incoming
// @access  Private
export const getIncomingRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const incoming = await SwapRequest.find({ 
      recipient: req.user!.id, 
      status: SwapStatus.PENDING 
    })
    .populate('offeredSlot')
    .populate('desiredSlot')
    .populate('requester', 'name email')
    .sort('-createdAt'); // Most recent first

    res.json(incoming);
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving incoming swap requests.' });
  }
};

// @desc    Get all outgoing swap requests (where I am the requester)
// @route   GET /api/swap-requests/outgoing
// @access  Private
export const getOutgoingRequests = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const outgoing = await SwapRequest.find({ 
      requester: req.user!.id 
    })
    .populate('offeredSlot')
    .populate('desiredSlot')
    .populate('recipient', 'name email')
    .sort('-createdAt');

    res.json(outgoing);
  } catch (error) {
    res.status(500).json({ message: 'Server error retrieving outgoing swap requests.' });
  }
};