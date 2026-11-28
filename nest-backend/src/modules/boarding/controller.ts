import type { Request, Response } from 'express';

import { auditContext, recordAudit } from '../../common/utils/audit';
import { sendSuccess } from '../../common/utils/response';
import { boardingService } from './service';
import type {
  CheckInInput,
  ListBoardingTripsQuery,
  ScanTicketInput,
  UndoBoardingInput,
} from './schema';

export const boardingController = {
  async listTrips(req: Request, res: Response) {
    const trips = await boardingService.listTrips(
      (req.validated?.query ?? {}) as ListBoardingTripsQuery,
    );
    sendSuccess(res, trips);
  },

  async manifest(req: Request, res: Response) {
    const manifest = await boardingService.manifest(req.params.tripId as string);
    sendSuccess(res, manifest);
  },

  async scan(req: Request, res: Response) {
    const result = await boardingService.scan(req.validated?.body as ScanTicketInput);
    sendSuccess(res, result);
  },

  async checkIn(req: Request, res: Response) {
    const result = await boardingService.checkIn(
      req.validated?.body as CheckInInput,
      req.user!.id,
    );

    await recordAudit({
      ...auditContext(req),
      action: 'BOARDING_CHECK_IN',
      entityType: 'BOOKING',
      entityId: (req.validated?.body as CheckInInput).bookingId,
      meta: {
        tripId: (req.validated?.body as CheckInInput).tripId,
        seatIds: (req.validated?.body as CheckInInput).seatIds,
        boarded: result.boarded,
      },
    });

    sendSuccess(res, result);
  },

  async undo(req: Request, res: Response) {
    const input = req.validated?.body as UndoBoardingInput;
    const result = await boardingService.undo(input);

    await recordAudit({
      ...auditContext(req),
      action: 'BOARDING_UNDO',
      entityType: 'BOOKING',
      entityId: input.bookingId,
      meta: { tripId: input.tripId, seatIds: input.seatIds, reason: input.reason },
    });

    sendSuccess(res, result);
  },
};
