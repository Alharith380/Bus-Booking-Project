import { Router } from 'express';

import { auth } from '../../common/guards/auth';
import { authLimiter } from '../../common/middleware/rate-limit';
import { validate } from '../../common/pipes/validate';
import { asyncHandler } from '../../common/utils/async-handler';
import { authController } from './controller';
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateMeSchema,
} from './schema';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), asyncHandler(authController.register));
router.post('/login', authLimiter, validate(loginSchema), asyncHandler(authController.login));

router.get('/me', auth, asyncHandler(authController.me));
router.patch('/me', auth, validate(updateMeSchema), asyncHandler(authController.updateMe));
router.post(
  '/change-password',
  auth,
  validate(changePasswordSchema),
  asyncHandler(authController.changePassword),
);

export default router;
