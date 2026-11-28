import { Router } from 'express';

import { asyncHandler } from '../../common/utils/async-handler';
import { companyController } from './controller';

const router = Router();

router.get('/', asyncHandler(companyController.info));

export default router;
