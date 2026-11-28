import { Router } from 'express';

import auditLogsRoutes from '../modules/audit-logs/routes';
import authRoutes from '../modules/auth/routes';
import boardingRoutes from '../modules/boarding/routes';
import bookingsRoutes from '../modules/bookings/routes';
import busTypesRoutes from '../modules/bus-types/routes';
import busesRoutes from '../modules/buses/routes';
import citiesRoutes from '../modules/cities/routes';
import companyRoutes from '../modules/company/routes';
import customersRoutes from '../modules/customers/routes';
import driversRoutes from '../modules/drivers/routes';
import holdsRoutes from '../modules/holds/routes';
import linesRoutes from '../modules/lines/routes';
import notificationsRoutes from '../modules/notifications/routes';
import paymentsRoutes, { bookingPaymentsRouter, stripeWebhookRouter } from '../modules/payments/routes';
import reportsRoutes from '../modules/reports/routes';
import schedulesRoutes from '../modules/schedules/routes';
import seatLayoutsRoutes from '../modules/seat-layouts/routes';
import tripsRoutes from '../modules/trips/routes';
import usersRoutes from '../modules/users/routes';

// نقطة الربط الوحيدة — كل المسارات مسطّحة تحت /api/v1 حسب العقد
const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', usersRoutes);
apiRouter.use('/customers', customersRoutes);
apiRouter.use('/cities', citiesRoutes);
apiRouter.use('/routes', linesRoutes);
apiRouter.use('/bus-types', busTypesRoutes);
apiRouter.use('/seat-layouts', seatLayoutsRoutes);
apiRouter.use('/buses', busesRoutes);
apiRouter.use('/trips', tripsRoutes);
apiRouter.use('/schedules', schedulesRoutes);
apiRouter.use('/holds', holdsRoutes);
apiRouter.use('/bookings', bookingsRoutes);
apiRouter.use('/bookings', bookingPaymentsRouter);
apiRouter.use('/payments', paymentsRoutes);
apiRouter.use('/webhooks', stripeWebhookRouter);
apiRouter.use('/notifications', notificationsRoutes);
apiRouter.use('/reports', reportsRoutes);
apiRouter.use('/audit-logs', auditLogsRoutes);
apiRouter.use('/drivers', driversRoutes);
apiRouter.use('/boarding', boardingRoutes);
apiRouter.use('/company', companyRoutes);

export default apiRouter;
