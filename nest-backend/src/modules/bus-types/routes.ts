import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { busTypesController } from './controller';
import { createBusTypeSchema, updateBusTypeSchema } from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST));

router.get('/', asyncHandler(busTypesController.list));
router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate(createBusTypeSchema),
  asyncHandler(busTypesController.create),
);
router.patch(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate(updateBusTypeSchema),
  asyncHandler(busTypesController.update),
);

export default router;
