import { Router } from 'express';
import * as userController from '../controllers/userController';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.use(authenticate);
router.use(authorize('Admin', 'Coordinator'));

router.get('/', userController.getUsers);
router.get('/:id', userController.getUserById);
router.post('/', userController.createUser);
router.put('/:id', userController.updateUser);
router.delete('/:id', userController.deleteUser);
router.post('/:id/profile-image', upload.single('profileImage'), userController.uploadProfileImage);
router.post('/:id/qrcode', userController.regenerateQRCode);

export default router;
