import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { bookingsController } from './controller';
import {
  cancelBookingSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingSchema,
} from './schema';

const router = Router();

router.use(auth);

router.post(
  '/',
  requireRole(ROLES.CUSTOMER, ROLES.RECEPTIONIST),
  validate(createBookingSchema),
  asyncHandler(bookingsController.create),
);

router.get(
  '/my',
  requireRole(ROLES.CUSTOMER),
  validate(listBookingsQuerySchema, 'query'),
  asyncHandler(bookingsController.listMine),
);

router.get(
  '/',
  requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST),
  validate(listBookingsQuerySchema, 'query'),
  asyncHandler(bookingsController.list),
);

router.get(
  '/by-reference/:ref',
  requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST),
  asyncHandler(bookingsController.byReference),
);

router.get('/:id/ticket', asyncHandler(bookingsController.ticket));

router.get(
  '/:id/receipt',
  requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST),
  asyncHandler(bookingsController.receipt),
);

router.patch(
  '/:id',
  requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST),
  validate(updateBookingSchema),
  asyncHandler(bookingsController.update),
);

router.post(
  '/:id/cancel',
  validate(cancelBookingSchema),
  asyncHandler(bookingsController.cancel),
);

router.get('/:id', asyncHandler(bookingsController.get));

export default router;
