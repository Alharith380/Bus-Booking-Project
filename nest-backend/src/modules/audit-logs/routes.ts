import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { auditLogsController } from './controller';
import { listAuditLogsQuerySchema } from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN));
router.get(
  '/',
  validate(listAuditLogsQuerySchema, 'query'),
  asyncHandler(auditLogsController.list),
);

export default router;
