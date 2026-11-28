import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { customersController } from './controller';
import { createCustomerSchema, listCustomersQuerySchema } from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.RECEPTIONIST, ROLES.ADMIN));

router.get('/', validate(listCustomersQuerySchema, 'query'), asyncHandler(customersController.list));
router.post('/', validate(createCustomerSchema), asyncHandler(customersController.create));

export default router;
