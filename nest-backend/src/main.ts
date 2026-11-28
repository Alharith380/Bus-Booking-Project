import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';

import { AppModule } from './app.module';
import legacyApi from './app';
import { connectDb, disconnectDb } from './config/db';
import { env } from './config/env';
import { startJobs, stopJobs } from './jobs';

async function bootstrap(): Promise<void> {
  await connectDb();

  const app = await NestFactory.create(AppModule, { bodyParser: false });
  app.use(legacyApi);
  app.enableShutdownHooks();
  await app.listen(env.PORT);
  console.log(`NestJS API running on http://localhost:${env.PORT} (base /api/v1)`);

  startJobs();

  const shutdown = async () => {
    stopJobs();
    await app.close();
    await disconnectDb();
  };

  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
}

bootstrap().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
