// backend/src/routes/swapRoutes.ts (RECTIFIED)

import { Router, Response } from 'express'; // Import Response from express
import { Server as SocketIOServer } from 'socket.io';
import { protect, AuthRequest } from '../middleware/auth'; // Import AuthRequest
import { 
  getSwappableSlots, 
  createSwapRequest, 
  respondToSwapRequest,
  getIncomingRequests,
  getOutgoingRequests
} from '../controllers/swapController';

// Export a function that returns the router
export default (io: SocketIOServer) => {
    const router = Router();
    
    // Pass io to controllers that need it for broadcasting
    // FIX: Explicitly type 'req' as AuthRequest and 'res' as Response
    const swapControllerWithIo = {
        createSwapRequest: (req: AuthRequest, res: Response) => createSwapRequest(req, res, io),
        respondToSwapRequest: (req: AuthRequest, res: Response) => respondToSwapRequest(req, res, io),
    };

    router.use(protect);

    // Marketplace route
    router.get('/swappable-slots', getSwappableSlots);

    // Request management - uses controller wrappers with io
    router.post('/swap-request', swapControllerWithIo.createSwapRequest);
    router.post('/swap-response/:requestId', swapControllerWithIo.respondToSwapRequest); 

    // Dashboard/Notifications views (These don't need the 'io' wrapper as they only read data)
    router.get('/swap-requests/incoming', getIncomingRequests);
    router.get('/swap-requests/outgoing', getOutgoingRequests);
    
    return router;
};