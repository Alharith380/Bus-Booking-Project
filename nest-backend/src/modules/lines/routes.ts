import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { linesController } from './controller';
import {
  createRouteSchema,
  listRoutesQuerySchema,
  routeStatusSchema,
  updateRouteSchema,
} from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST));

router.get('/', validate(listRoutesQuerySchema, 'query'), asyncHandler(linesController.list));
router.post(
  '/',
  requireRole(ROLES.ADMIN),
  validate(createRouteSchema),
  asyncHandler(linesController.create),
);
router.patch(
  '/:id',
  requireRole(ROLES.ADMIN),
  validate(updateRouteSchema),
  asyncHandler(linesController.update),
);
router.patch(
  '/:id/status',
  requireRole(ROLES.ADMIN),
  validate(routeStatusSchema),
  asyncHandler(linesController.setStatus),
);

export default router;
