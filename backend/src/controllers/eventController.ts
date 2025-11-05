import type { Response } from 'express';
import Event, { EventStatus } from '../models/Event';
import type { IEvent } from '../models/Event';
import type { AuthRequest } from '../middleware/auth'; // Custom request type with user data

// Helper: Ensure the request body has the necessary fields
interface EventBody {
  title: string;
  startTime: Date;
  endTime: Date;
  status?: EventStatus;
}

// @desc    Create a new event/slot
// @route   POST /api/events
// @access  Private (Requires authentication)
export const createEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  const { title, startTime, endTime } = req.body as EventBody;
  
  if (!title || !startTime || !endTime) {
    res.status(400).json({ message: 'Title, start time, and end time are requisite fields.' });
    return;
  }

  try {
    const newEvent: IEvent = new Event({
      title,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      owner: req.user!.id, // Set the owner from the authenticated user ID
      status: EventStatus.BUSY, // Default status for a newly created event
    });

    const createdEvent = await newEvent.save();
    res.status(201).json(createdEvent);
  } catch (error) {
    console.error(`Event creation error: ${error}`);
    res.status(500).json({ message: 'Server error during event creation.' });
  }
};

// @desc    Get all events for the logged-in user
// @route   GET /api/events
// @access  Private
export const getMyEvents = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Retrieve all events where the owner matches the authenticated user ID
    const events = await Event.find({ owner: req.user!.id }).sort('startTime');
    res.json(events);
  } catch (error) {
    console.error(`Fetch events error: ${error}`);
    res.status(500).json({ message: 'Server error retrieving user events.' });
  }
};

// @desc    Update an existing event (title, times, or status)
// @route   PUT /api/events/:id
// @access  Private (User must own the event)
export const updateEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const updates = req.body as Partial<EventBody & { status: EventStatus }>;
  
  try {
    let event = await Event.findById(id);

    if (!event) {
      res.status(404).json({ message: 'Event record not found.' });
      return;
    }

    // CRITICAL: **Authorization Check** - Ensure the user owns the event
    if (event.owner.toString() !== req.user!.id) {
      res.status(403).json({ message: 'Forbidden: You are not **authorized** to modify this event.' });
      return;
    }
    
    // Disallow status changes if the slot is already pending a swap
    if (event.status === EventStatus.SWAP_PENDING && updates.status !== EventStatus.SWAP_PENDING) {
        res.status(400).json({ message: 'Cannot modify a slot currently involved in a pending swap transaction.' });
        return;
    }

    // Apply updates
    if (updates.title) event.title = updates.title;
    if (updates.startTime) event.startTime = new Date(updates.startTime);
    if (updates.endTime) event.endTime = new Date(updates.endTime);
    if (updates.status && Object.values(EventStatus).includes(updates.status)) {
        event.status = updates.status;
    }

    const updatedEvent = await event.save();
    res.json(updatedEvent);
    
  } catch (error) {
    console.error(`Event update error: ${error}`);
    res.status(500).json({ message: 'Server error during event update.' });
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (User must own the event)
export const deleteEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  try {
    const event = await Event.findById(id);

    if (!event) {
      res.status(404).json({ message: 'Event record not found.' });
      return;
    }

    // CRITICAL: Authorization Check
    if (event.owner.toString() !== req.user!.id) {
      res.status(403).json({ message: 'Forbidden: You are not **empowered** to delete this event.' });
      return;
    }

    // Safeguard: Cannot delete if pending a swap transaction
    if (event.status === EventStatus.SWAP_PENDING) {
      res.status(400).json({ message: 'Cannot delete a slot currently involved in a pending swap transaction.' });
      return;
    }

    await event.deleteOne(); // Use deleteOne() on the document instance
    res.json({ message: 'Event successfully **eradicated** from the calendar.' });
  } catch (error) {
    console.error(`Event deletion error: ${error}`);
    res.status(500).json({ message: 'Server error during event deletion.' });
  }
};