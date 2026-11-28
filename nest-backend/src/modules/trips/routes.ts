import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth, optionalAuth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { tripsController } from './controller';
import {
  cancelTripSchema,
  createTripSchema,
  listTripsQuerySchema,
  searchTripsQuerySchema,
  updateTripSchema,
} from './schema';

const router = Router();

router.get(
  '/search',
  optionalAuth,
  validate(searchTripsQuerySchema, 'query'),
  asyncHandler(tripsController.search),
);

router.get(
  '/',
  auth,
  requireRole(ROLES.ADMIN),
  validate(listTripsQuerySchema, 'query'),
  asyncHandler(tripsController.list),
);

router.post(
  '/',
  auth,
  requireRole(ROLES.ADMIN),
  validate(createTripSchema),
  asyncHandler(tripsController.create),
);

router.get('/:id', optionalAuth, asyncHandler(tripsController.get));
router.get('/:id/seats', optionalAuth, asyncHandler(tripsController.seats));

router.patch(
  '/:id',
  auth,
  requireRole(ROLES.ADMIN),
  validate(updateTripSchema),
  asyncHandler(tripsController.update),
);

router.post(
  '/:id/cancel',
  auth,
  requireRole(ROLES.ADMIN),
  validate(cancelTripSchema),
  asyncHandler(tripsController.cancel),
);

router.post(
  '/:id/complete',
  auth,
  requireRole(ROLES.ADMIN),
  asyncHandler(tripsController.complete),
);

export default router;
