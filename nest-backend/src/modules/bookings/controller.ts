import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { bookingsService } from './service';
import type {
  CancelBookingInput,
  CreateBookingInput,
  ListBookingsQuery,
  UpdateBookingInput,
} from './schema';

export const bookingsController = {
  async create(req: Request, res: Response) {
    const booking = await bookingsService.create(req.validated?.body as CreateBookingInput, {
      id: req.user!.id,
      role: req.user!.role,
    });

    await recordAudit({
      ...auditContext(req),
      action: 'BOOKING_CREATED',
      entityType: 'BOOKING',
      entityId: booking.id,
      meta: { bookingReference: booking.bookingReference, totalPrice: booking.totalPrice },
    });

    sendCreated(res, booking);
  },

  async listMine(req: Request, res: Response) {
    const result = await bookingsService.listMine(
      (req.validated?.query ?? {}) as ListBookingsQuery,
      req.user!.id,
    );
    sendSuccess(res, result.data, result.meta);
  },

  async list(req: Request, res: Response) {
    const result = await bookingsService.list(
      (req.validated?.query ?? {}) as ListBookingsQuery,
      { id: req.user!.id, role: req.user!.role },
    );
    sendSuccess(res, result.data, result.meta);
  },

  async byReference(req: Request, res: Response) {
    const booking = await bookingsService.byReference(req.params.ref as string, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, booking);
  },

  async get(req: Request, res: Response) {
    const booking = await bookingsService.get(req.params.id as string, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, booking);
  },

  async update(req: Request, res: Response) {
    const booking = await bookingsService.update(
      req.params.id as string,
      req.validated?.body as UpdateBookingInput,
      { id: req.user!.id, role: req.user!.role },
    );

    await recordAudit({
      ...auditContext(req),
      action: 'BOOKING_UPDATED',
      entityType: 'BOOKING',
      entityId: req.params.id as string,
      meta: { bookingReference: booking.bookingReference },
    });

    sendSuccess(res, booking);
  },

  async cancel(req: Request, res: Response) {
    const result = await bookingsService.cancel(
      req.params.id as string,
      req.validated?.body as CancelBookingInput,
      { id: req.user!.id, role: req.user!.role },
    );

    if ((result as { cancelled?: boolean }).cancelled) {
      await recordAudit({
        ...auditContext(req),
        action: 'BOOKING_CANCELLED',
        entityType: 'BOOKING',
        entityId: req.params.id as string,
        meta: {
          refundAmount: (result as { refundAmount?: number }).refundAmount,
          refundPercent: (result as { refundPercent?: number }).refundPercent,
        },
      });
    }

    sendSuccess(res, result);
  },

  async ticket(req: Request, res: Response) {
    const ticket = await bookingsService.ticket(req.params.id as string, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, ticket);
  },

  async receipt(req: Request, res: Response) {
    const receipt = await bookingsService.receipt(req.params.id as string, {
      id: req.user!.id,
      role: req.user!.role,
    });
    sendSuccess(res, receipt);
  },
};
