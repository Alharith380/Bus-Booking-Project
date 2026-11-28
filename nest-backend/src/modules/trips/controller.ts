import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendCreated, sendSuccess } from '../../common/utils/response';
import { tripsService } from './service';
import type { CreateTripInput, ListTripsQuery, SearchTripsQuery, UpdateTripInput } from './schema';

export const tripsController = {
  async search(req: Request, res: Response) {
    const trips = await tripsService.search((req.validated?.query ?? {}) as SearchTripsQuery);
    sendSuccess(res, trips);
  },

  async list(req: Request, res: Response) {
    const result = await tripsService.list(
      (req.validated?.query ?? {}) as ListTripsQuery,
      req.user!.role,
    );
    sendSuccess(res, result.data, result.meta);
  },

  async get(req: Request, res: Response) {
    const trip = await tripsService.get(req.params.id as string, req.user?.role);
    sendSuccess(res, trip);
  },

  async seats(req: Request, res: Response) {
    const seats = await tripsService.seats(req.params.id as string, req.user?.id);
    sendSuccess(res, seats);
  },

  async create(req: Request, res: Response) {
    const trip = await tripsService.create(req.validated?.body as CreateTripInput, req.user!.id);
    await recordAudit({
      ...auditContext(req),
      action: 'TRIP_CREATED',
      entityType: 'TRIP',
      entityId: trip.id,
    });
    sendCreated(res, trip);
  },

  async update(req: Request, res: Response) {
    const trip = await tripsService.update(req.params.id as string, req.validated?.body as UpdateTripInput);
    await recordAudit({
      ...auditContext(req),
      action: 'TRIP_UPDATED',
      entityType: 'TRIP',
      entityId: req.params.id as string,
    });
    sendSuccess(res, trip);
  },

  async cancel(req: Request, res: Response) {
    const body = req.validated?.body as { reason: string; confirm: boolean };
    const result = await tripsService.cancel(req.params.id as string, body.reason, body.confirm);
    if ((result as { willCancel?: boolean }).willCancel) {
      await recordAudit({
        ...auditContext(req),
        action: 'TRIP_CANCELLED',
        entityType: 'TRIP',
        entityId: req.params.id as string,
        meta: { reason: body.reason, affectedBookings: (result as { affectedBookings?: number }).affectedBookings },
      });
    }
    sendSuccess(res, result);
  },

  async complete(req: Request, res: Response) {
    const result = await tripsService.complete(req.params.id as string);
    await recordAudit({
      ...auditContext(req),
      action: 'TRIP_COMPLETED',
      entityType: 'TRIP',
      entityId: req.params.id as string,
    });
    sendSuccess(res, result);
  },
};
