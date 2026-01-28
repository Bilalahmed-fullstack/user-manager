import { User } from '../types';
import { UserRepository } from '../repositories/user-repository';
import { DatabaseSimulator } from '../queue/async-queue';
import { NotFoundError } from '../utils/errors';
import { logger } from '../utils/logger';
import { recordCacheHit, recordCacheMiss } from '../monitoring/prometheus';
import { config } from '../config';
import { getCacheInstance } from './cache-instance';

export class UserService {
  private cache = getCacheInstance();
  private repository: UserRepository;
  private databaseSimulator: DatabaseSimulator;
  private pendingRequests: Map<number, Promise<User>>;

  constructor() {
    this.repository = new UserRepository();
    this.databaseSimulator = new DatabaseSimulator();
    this.pendingRequests = new Map();
  }

  async getUserById(id: number): Promise<User> {
    const cached = this.cache.get(id.toString());
    if (cached) {
      logger.debug({ userId: id }, 'Cache hit');
      if (config.enablePrometheus) {
        recordCacheHit();
      }
      return cached;
    }

    if (config.enablePrometheus) {
      recordCacheMiss();
    }

    const existingRequest = this.pendingRequests.get(id);
    if (existingRequest) {
      logger.debug({ userId: id }, 'Waiting for pending request');
      return existingRequest;
    }

    const requestPromise = this.fetchAndCacheUser(id);
    this.pendingRequests.set(id, requestPromise);

    try {
      const user = await requestPromise;
      return user;
    } finally {
      this.pendingRequests.delete(id);
    }
  }

  private async fetchAndCacheUser(id: number): Promise<User> {
    const exists = await this.repository.exists(id);
    if (!exists) {
      throw new NotFoundError(
        `User with ID ${id} was not found. Please verify the user ID and try again.`
      );
    }

    await this.databaseSimulator.fetchUser(id);
    const user = await this.repository.findById(id);

    this.cache.set(id.toString(), user);
    logger.debug({ userId: id }, 'Cached user data');

    return user;
  }

  async createUser(userData: Omit<User, 'id'>): Promise<User> {
    const user = await this.repository.create(userData);
    this.cache.set(user.id.toString(), user);
    return user;
  }
}
