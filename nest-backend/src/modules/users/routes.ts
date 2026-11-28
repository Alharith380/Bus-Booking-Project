import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { usersController } from './controller';
import { createUserSchema, listUsersQuerySchema, statusSchema, updateUserSchema } from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN));

router.get('/', validate(listUsersQuerySchema, 'query'), asyncHandler(usersController.list));
router.post('/', validate(createUserSchema), asyncHandler(usersController.create));
router.get('/:id', asyncHandler(usersController.get));
router.patch('/:id', validate(updateUserSchema), asyncHandler(usersController.update));
router.patch('/:id/status', validate(statusSchema), asyncHandler(usersController.setStatus));

export default router;
