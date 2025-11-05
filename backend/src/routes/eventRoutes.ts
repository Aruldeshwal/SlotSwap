import { Router } from 'express';
import { protect } from '../middleware/auth';
import { createEvent, getMyEvents, updateEvent, deleteEvent } from '../controllers/eventController';

const router = Router();

// All routes here are protected and require a valid JWT
router.use(protect);

router.route('/')
  .post(createEvent)    // POST /api/events
  .get(getMyEvents);    // GET /api/events

router.route('/:id')
  .put(updateEvent)     // PUT /api/events/:id
  .delete(deleteEvent); // DELETE /api/events/:id

export default router;