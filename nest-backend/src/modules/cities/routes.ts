import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth, optionalAuth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { citiesController } from './controller';
import { createCitySchema, updateCitySchema } from './schema';

const router = Router();

router.get('/', optionalAuth, asyncHandler(citiesController.list));
router.post(
  '/',
  auth,
  requireRole(ROLES.ADMIN),
  validate(createCitySchema),
  asyncHandler(citiesController.create),
);
router.patch(
  '/:id',
  auth,
  requireRole(ROLES.ADMIN),
  validate(updateCitySchema),
  asyncHandler(citiesController.update),
);

export default router;
