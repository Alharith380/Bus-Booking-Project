import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/bus_api'),
  JWT_SECRET: z.string().min(1).default('change-me-in-production'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  HOLD_MINUTES: z.coerce.number().int().positive().default(10),
  PAYMENT_DEADLINE_MINUTES: z.coerce.number().int().positive().default(120),
  STRIPE_SYP_PER_USD: z.coerce.number().positive().default(143),
  TICKET_SECRET: z.string().min(1).default('change-me-ticket-secret'),
  STRIPE_SECRET_KEY: z.string().default(''),
  STRIPE_PUBLISHABLE_KEY: z.string().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().default(''),
  COMPANY_NAME: z.string().default('شركة النقل'),
  ADMIN_FULL_NAME: z.string().default('مدير النظام'),
  ADMIN_PHONE: z.string().default('0999999999'),
  ADMIN_PASSWORD: z.string().default('Admin@1234'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
