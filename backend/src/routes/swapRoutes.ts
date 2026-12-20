import { Router, Response } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { protect, AuthRequest } from '../middleware/auth';
import {
  getSwappableSlots,
  createSwapRequest,
  respondToSwapRequest,
  cancelSwapRequest,
  getIncomingRequests,
  getOutgoingRequests,
} from '../controllers/swapController';

// Export a function that returns the router
export default (io: SocketIOServer) => {
  const router = Router();

  const swapControllerWithIo = {
    createSwapRequest: (req: AuthRequest, res: Response) => createSwapRequest(req, res, io),
    respondToSwapRequest: (req: AuthRequest, res: Response) => respondToSwapRequest(req, res, io),
    cancelSwapRequest: (req: AuthRequest, res: Response) => cancelSwapRequest(req, res, io),
  };

  router.use(protect);

  // Marketplace route
  router.get('/swappable-slots', getSwappableSlots);

  // Request management
  router.post('/swap-request', swapControllerWithIo.createSwapRequest);
  router.post('/swap-response/:requestId', swapControllerWithIo.respondToSwapRequest);
  router.post('/swap-request/:requestId/cancel', swapControllerWithIo.cancelSwapRequest);
  router.delete('/swap-request/:requestId', swapControllerWithIo.cancelSwapRequest);

  // Dashboard/Notifications views
  router.get('/swap-requests/incoming', getIncomingRequests);
  router.get('/swap-requests/outgoing', getOutgoingRequests);

  return router;
};
