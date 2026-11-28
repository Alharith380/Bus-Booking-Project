import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { busesController } from './controller';
import {
  busStatusSchema,
  createBusSchema,
  listBusesQuerySchema,
  updateBusSchema,
} from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN));

router.get('/', validate(listBusesQuerySchema, 'query'), asyncHandler(busesController.list));
router.post('/', validate(createBusSchema), asyncHandler(busesController.create));
router.get('/:id', asyncHandler(busesController.get));
router.patch('/:id', validate(updateBusSchema), asyncHandler(busesController.update));
router.patch('/:id/status', validate(busStatusSchema), asyncHandler(busesController.setStatus));

export default router;
