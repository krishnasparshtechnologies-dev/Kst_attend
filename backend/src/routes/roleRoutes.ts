import { Router } from 'express';
import * as roleController from '../controllers/roleController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/dashboard-metadata', roleController.getDashboardMetadata);
router.use(authenticate);
router.get('/', roleController.getRoles);
router.get('/:id', roleController.getRoleById);

export default router;
