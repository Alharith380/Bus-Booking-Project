import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { seatLayoutsController } from './controller';
import {
  createSeatLayoutSchema,
  listSeatLayoutsQuerySchema,
  updateSeatLayoutSchema,
  updateSeatSchema,
} from './schema';

const router = Router();

router.use(auth);

router.get(
  '/',
  validate(listSeatLayoutsQuerySchema, 'query'),
  asyncHandler(seatLayoutsController.list),
);
router.get('/:id', asyncHandler(seatLayoutsController.get));
router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate(createSeatLayoutSchema),
  asyncHandler(seatLayoutsController.create),
);
router.patch(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate(updateSeatLayoutSchema),
  asyncHandler(seatLayoutsController.update),
);
router.patch(
  '/:id/seats/:seatId',
  requireRole(ROLES.ADMIN),
  validate(updateSeatSchema),
  asyncHandler(seatLayoutsController.updateSeat),
);

export default router;
