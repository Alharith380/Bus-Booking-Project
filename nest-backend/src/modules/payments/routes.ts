import { Router } from 'express';

import { ROLES } from '../../common/constants/roles';
import { auth } from '../../common/guards/auth';
import { requireRole } from '../../common/guards/require-role';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { paymentsController } from './controller';
import { refundSchema, stripeConfirmSchema } from './schema';

/** مسارات الدفعات المتداخلة تحت الحجز: /bookings/:id/payments */
export const bookingPaymentsRouter = Router();

bookingPaymentsRouter.get(
  '/:id/payments',
  auth,
  requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST),
  asyncHandler(paymentsController.list),
);
bookingPaymentsRouter.post(
  '/:id/checkout',
  auth,
  requireRole(ROLES.CUSTOMER, ROLES.ADMIN, ROLES.RECEPTIONIST),
  asyncHandler(paymentsController.checkout),
);
bookingPaymentsRouter.post(
  '/:id/stripe/confirm',
  auth,
  requireRole(ROLES.CUSTOMER, ROLES.ADMIN, ROLES.RECEPTIONIST),
  validate(stripeConfirmSchema),
  asyncHandler(paymentsController.stripeConfirm),
);

/** مسارات الاسترداد المستقلة: /payments/:id/refund */
const router = Router();

router.use(auth, requireRole(ROLES.ADMIN, ROLES.RECEPTIONIST));
router.post('/:id/refund', validate(refundSchema), asyncHandler(paymentsController.refund));

export default router;

/** Webhook Stripe: /webhooks/stripe */
export const stripeWebhookRouter = Router();
stripeWebhookRouter.post('/stripe', asyncHandler(paymentsController.webhook));