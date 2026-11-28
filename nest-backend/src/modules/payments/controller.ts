import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendSuccess } from '../../common/utils/response';
import { paymentsService } from './service';
import type { RefundInput, StripeConfirmInput } from './schema';

export const paymentsController = {
  async list(req: Request, res: Response) {
    const payments = await paymentsService.list(req.params.id as string, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, payments);
  },

  async refund(req: Request, res: Response) {
    const result = await paymentsService.refund(
      req.params.id as string,
      req.validated?.body as RefundInput,
      { id: req.user!.id, role: req.user!.role },
    );

    await recordAudit({
      ...auditContext(req),
      action: 'PAYMENT_REFUNDED',
      entityType: 'PAYMENT',
      entityId: req.params.id as string,
      meta: { amount: result.refund.amount, bookingId: result.refund.bookingId },
    });

    sendSuccess(res, result);
  },

  async checkout(req: Request, res: Response) {
    const result = await paymentsService.createCheckoutSession(req.params.id as string, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, result);
  },

  async stripeConfirm(req: Request, res: Response) {
    const result = await paymentsService.confirmStripePayment(
      req.params.id as string,
      (req.validated?.body as StripeConfirmInput).sessionId,
      { id: req.user!.id, role: req.user!.role },
    );
    sendSuccess(res, result);
  },

  async webhook(req: Request, res: Response) {
    const signature = String(req.headers['stripe-signature'] ?? '');
    const result = await paymentsService.handleStripeWebhook(req.body as Buffer, signature);
    sendSuccess(res, result);
  },
};
