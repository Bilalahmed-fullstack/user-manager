import { Router, type IRouter } from 'express';
import userRoutes from './user-routes';

const router: IRouter = Router();

router.use('/', userRoutes);

export default router;
