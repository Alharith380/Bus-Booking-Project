import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { errorHandler, notFoundHandler } from './common/filters/error-handler';
import { apiLimiter } from './common/middleware/rate-limit';
import { env } from './config/env';
import { registerNotificationListeners } from './modules/notifications/listeners';
import apiRouter from './routes';

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({
    origin:
      env.CORS_ORIGIN === '*'
        ? true
        : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  }),
);
app.use('/api/v1/webhooks/stripe', express.raw({ type: 'application/json' }));
app.use((req, res, next) => {
  if (req.path === '/api/v1/webhooks/stripe') return next();
  express.json({ limit: '1mb' })(req, res, next);
});

registerNotificationListeners();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/v1', apiLimiter, apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
