import mongoose, { FilterQuery } from 'mongoose';
import Event, { IEvent } from '../models/Event';

interface OverlapCheckParams {
  ownerId: string | mongoose.Types.ObjectId;
  startTime: Date;
  endTime: Date;
  excludeEventIds?: Array<string | mongoose.Types.ObjectId>;
  session?: mongoose.ClientSession | null;
}

/**
 * Finds an existing event owned by `ownerId` whose [startTime, endTime) window overlaps
 * the given [startTime, endTime) interval. Back-to-back events (end === start) do not overlap.
 */
export const findOverlappingEvent = async ({
  ownerId,
  startTime,
  endTime,
  excludeEventIds,
  session,
}: OverlapCheckParams): Promise<IEvent | null> => {
  const filter: FilterQuery<IEvent> = {
    owner: ownerId,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  };

  if (excludeEventIds && excludeEventIds.length > 0) {
    filter._id = { $nin: excludeEventIds };
  }

  const query = Event.findOne(filter);
  if (session) {
    query.session(session);
  }
  return query;
};
