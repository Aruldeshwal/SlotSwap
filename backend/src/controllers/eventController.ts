import type { Response } from 'express';
import mongoose from 'mongoose';
import Event, { EventStatus } from '../models/Event';
import type { IEvent } from '../models/Event';
import type { AuthRequest } from '../middleware/auth';
import { findOverlappingEvent } from '../utils/eventOverlap';

interface EventBody {
  title: unknown;
  startTime: unknown;
  endTime: unknown;
  status?: unknown;
}

const USER_SETTABLE_STATUSES = new Set<EventStatus>([
  EventStatus.BUSY,
  EventStatus.SWAPPABLE,
]);

const parseValidDate = (value: unknown): Date | null => {
  if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) {
    return null;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

// @desc    Create a new event/slot
// @route   POST /api/events
// @access  Private (Requires authentication)
export const createEvent = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, startTime, endTime, status } = (req.body ?? {}) as Partial<EventBody>;

    if (typeof title !== 'string' || !title.trim() || startTime === undefined || endTime === undefined) {
      res.status(400).json({ message: 'Title, start time, and end time are requisite fields.' });
      return;
    }

    const parsedStart = parseValidDate(startTime);
    const parsedEnd = parseValidDate(endTime);
    if (!parsedStart || !parsedEnd) {
      res.status(400).json({ message: 'Start time and end time must be valid dates.' });
      return;
    }
    if (parsedEnd <= parsedStart) {
      res.status(400).json({ message: 'End time must be after start time.' });
      return;
    }

    let initialStatus = EventStatus.BUSY;
    if (status !== undefined) {
      if (typeof status !== 'string' || !USER_SETTABLE_STATUSES.has(status as EventStatus)) {
        res.status(400).json({ message: 'Initial status must be either BUSY or SWAPPABLE.' });
        return;
      }
      initialStatus = status as EventStatus;
    }

    const overlapping = await findOverlappingEvent({
      ownerId: req.user!.id,
      startTime: parsedStart,
      endTime: parsedEnd,
    });
    if (overlapping) {
      res.status(409).json({ message: 'This time slot overlaps with an existing event on your calendar.' });
      return;
    }

    const newEvent: IEvent = new Event({
      title: title.trim(),
      startTime: parsedStart,
      endTime: parsedEnd,
      owner: req.user!.id,
      status: initialStatus,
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

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ message: 'Invalid event ID format.' });
    return;
  }

  try {
    const updates = (req.body ?? {}) as Partial<EventBody>;
    const event = await Event.findById(id);

    if (!event) {
      res.status(404).json({ message: 'Event record not found.' });
      return;
    }

    // Authorization Check - Ensure the user owns the event
    if (event.owner.toString() !== req.user!.id) {
      res.status(403).json({ message: 'Forbidden: You are not authorized to modify this event.' });
      return;
    }

    // Disallow any modifications if the slot is currently pending a swap
    if (event.status === EventStatus.SWAP_PENDING) {
      res.status(400).json({ message: 'Cannot modify a slot currently involved in a pending swap transaction.' });
      return;
    }

    if (updates.title !== undefined) {
      if (typeof updates.title !== 'string' || !updates.title.trim()) {
        res.status(400).json({ message: 'Title must be a non-empty string.' });
        return;
      }
      event.title = updates.title.trim();
    }

    let nextStart = event.startTime;
    let nextEnd = event.endTime;

    if (updates.startTime !== undefined) {
      const parsedStart = parseValidDate(updates.startTime);
      if (!parsedStart) {
        res.status(400).json({ message: 'Start time must be a valid date.' });
        return;
      }
      nextStart = parsedStart;
    }

    if (updates.endTime !== undefined) {
      const parsedEnd = parseValidDate(updates.endTime);
      if (!parsedEnd) {
        res.status(400).json({ message: 'End time must be a valid date.' });
        return;
      }
      nextEnd = parsedEnd;
    }

    if (nextEnd <= nextStart) {
      res.status(400).json({ message: 'End time must be after start time.' });
      return;
    }

    if (updates.startTime !== undefined || updates.endTime !== undefined) {
      const overlapping = await findOverlappingEvent({
        ownerId: req.user!.id,
        startTime: nextStart,
        endTime: nextEnd,
        excludeEventIds: [event._id as mongoose.Types.ObjectId],
      });
      if (overlapping) {
        res.status(409).json({ message: 'Updated time slot overlaps with an existing event on your calendar.' });
        return;
      }
    }

    event.startTime = nextStart;
    event.endTime = nextEnd;

    if (updates.status !== undefined) {
      if (typeof updates.status !== 'string' || !USER_SETTABLE_STATUSES.has(updates.status as EventStatus)) {
        res.status(400).json({ message: 'Status must be either BUSY or SWAPPABLE.' });
        return;
      }
      event.status = updates.status as EventStatus;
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

  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(400).json({ message: 'Invalid event ID format.' });
    return;
  }

  try {
    const event = await Event.findById(id);

    if (!event) {
      res.status(404).json({ message: 'Event record not found.' });
      return;
    }

    // Authorization Check
    if (event.owner.toString() !== req.user!.id) {
      res.status(403).json({ message: 'Forbidden: You are not authorized to delete this event.' });
      return;
    }

    // Safeguard: Cannot delete if pending a swap transaction
    if (event.status === EventStatus.SWAP_PENDING) {
      res.status(400).json({ message: 'Cannot delete a slot currently involved in a pending swap transaction.' });
      return;
    }

    await event.deleteOne();
    res.json({ message: 'Event successfully deleted from the calendar.' });
  } catch (error) {
    console.error(`Event deletion error: ${error}`);
    res.status(500).json({ message: 'Server error during event deletion.' });
  }
};
