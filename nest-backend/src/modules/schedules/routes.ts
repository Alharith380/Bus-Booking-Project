import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { schedulesController } from './controller';
import {
  createScheduleSchema,
  generateRangeSchema,
  scheduleStatusSchema,
  updateScheduleSchema,
} from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN));

router.get('/', asyncHandler(schedulesController.list));
router.post('/', validate(createScheduleSchema), asyncHandler(schedulesController.create));
router.get('/:id', asyncHandler(schedulesController.get));
router.patch('/:id', validate(updateScheduleSchema), asyncHandler(schedulesController.update));
router.patch(
  '/:id/status',
  validate(scheduleStatusSchema),
  asyncHandler(schedulesController.setStatus),
);
router.post(
  '/:id/preview',
  validate(generateRangeSchema),
  asyncHandler(schedulesController.preview),
);
router.post(
  '/:id/generate',
  validate(generateRangeSchema),
  asyncHandler(schedulesController.generate),
);

export default router;
