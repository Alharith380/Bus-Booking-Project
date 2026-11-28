import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { boardingLimiter } from '../../common/middleware/rate-limit';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { boardingController } from './controller';
import {
  checkInSchema,
  listBoardingTripsQuerySchema,
  scanTicketSchema,
  undoBoardingSchema,
} from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN, ROLES.SUPERVISOR));

router.get(
  '/trips',
  validate(listBoardingTripsQuerySchema, 'query'),
  asyncHandler(boardingController.listTrips),
);
router.get('/trips/:tripId/passengers', asyncHandler(boardingController.manifest));
router.post(
  '/scan',
  boardingLimiter,
  validate(scanTicketSchema),
  asyncHandler(boardingController.scan),
);
router.post('/check-in', validate(checkInSchema), asyncHandler(boardingController.checkIn));
router.post('/undo', validate(undoBoardingSchema), asyncHandler(boardingController.undo));

export default router;
