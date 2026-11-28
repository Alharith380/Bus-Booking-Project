import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { holdsController } from './controller';
import { createHoldSchema } from './schema';

const router = Router();

router.use(auth);

router.post(
  '/',
  requireRole(ROLES.CUSTOMER, ROLES.RECEPTIONIST),
  validate(createHoldSchema),
  asyncHandler(holdsController.create),
);

router.delete('/:holdId', asyncHandler(holdsController.release));

export default router;
