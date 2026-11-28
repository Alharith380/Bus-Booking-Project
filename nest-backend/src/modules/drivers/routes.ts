import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { driversController } from './controller';
import {
  createDriverSchema,
  driverStatusSchema,
  listDriversQuerySchema,
  updateDriverSchema,
} from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN));

router.get('/', validate(listDriversQuerySchema, 'query'), asyncHandler(driversController.list));
router.post('/', validate(createDriverSchema), asyncHandler(driversController.create));
router.get('/:id', asyncHandler(driversController.get));
router.patch('/:id', validate(updateDriverSchema), asyncHandler(driversController.update));
router.patch('/:id/status', validate(driverStatusSchema), asyncHandler(driversController.setStatus));

export default router;
