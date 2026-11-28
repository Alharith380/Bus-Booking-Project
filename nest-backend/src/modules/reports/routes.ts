import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { reportsController } from './controller';
import { bookingsReportQuerySchema, reportRangeSchema } from './schema';

const router = Router();

router.use(auth, requireRole(ROLES.ADMIN));

router.get('/summary', validate(reportRangeSchema, 'query'), asyncHandler(reportsController.summary));
router.get(
  '/bookings',
  validate(bookingsReportQuerySchema, 'query'),
  asyncHandler(reportsController.bookings),
);

export default router;
