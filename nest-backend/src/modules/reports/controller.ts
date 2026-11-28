import type { Request, Response } from 'express';

import { sendSuccess } from '../../common/utils/response';
import { reportsService } from './service';
import type { BookingsReportQuery, ReportRangeInput } from './schema';

export const reportsController = {
  async summary(req: Request, res: Response) {
    const summary = await reportsService.summary(req.validated?.query as ReportRangeInput);
    sendSuccess(res, summary);
  },

  async bookings(req: Request, res: Response) {
    const rows = await reportsService.bookings(req.validated?.query as BookingsReportQuery);
    sendSuccess(res, rows);
  },
};
