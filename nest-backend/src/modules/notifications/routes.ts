import { Router } from 'express';

import { auth } from '../../common/guards/auth';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { notificationsController } from './controller';
import { listNotificationsQuerySchema } from './schema';

const router = Router();

router.use(auth);

router.get(
  '/',
  validate(listNotificationsQuerySchema, 'query'),
  asyncHandler(notificationsController.list),
);
router.patch('/read-all', asyncHandler(notificationsController.markAllRead));
router.patch('/:id/read', asyncHandler(notificationsController.markRead));

export default router;
