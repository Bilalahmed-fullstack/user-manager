import { Router, type IRouter, Request, Response, NextFunction } from 'express';
import {
  UserController,
  validateUserId,
  validateCreateUser,
} from '../../controllers/user-controller';
import { CacheController } from '../../controllers/cache-controller';
import { HealthController } from '../../controllers/health-controller';
import { UserService } from '../../services/user-service';
import { CacheService } from '../../services/cache-service';
import { HealthService } from '../../services/health-service';

const router: IRouter = Router();
const userService = new UserService();
const cacheService = new CacheService();
const healthService = new HealthService(cacheService);

const userController = new UserController(userService);
const cacheController = new CacheController(cacheService);
const healthController = new HealthController(healthService);

router.get('/users/:id', validateUserId, (req: Request, res: Response, next: NextFunction) => {
  userController.getUserById(req, res, next);
});

router.post('/users', validateCreateUser, (req: Request, res: Response, next: NextFunction) => {
  userController.createUser(req, res, next);
});

router.get('/cache-status', (req: Request, res: Response, next: NextFunction) => {
  cacheController.getCacheStatus(req, res, next);
});

router.delete('/cache', (req: Request, res: Response, next: NextFunction) => {
  cacheController.clearCache(req, res, next);
});

router.get('/health', (req: Request, res: Response, next: NextFunction) => {
  healthController.getHealthStatus(req, res, next);
});

export default router;
