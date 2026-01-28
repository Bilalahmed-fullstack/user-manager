import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { User } from '../types';
import { logger } from '../utils/logger';
import { NotFoundError } from '../utils/errors';

interface UserData {
  [key: string]: User;
}

export class UserRepository {
  private dataPath: string;
  private users: UserData = {};

  constructor() {
    this.dataPath = join(process.cwd(), 'data', 'mock-users.json');
    this.loadUsers();
  }

  private loadUsers(): void {
    try {
      const fileContent = readFileSync(this.dataPath, 'utf-8');
      this.users = JSON.parse(fileContent);
      logger.info({ count: Object.keys(this.users).length }, 'Loaded mock users');
    } catch (error) {
      logger.error({ error, path: this.dataPath }, 'Failed to load mock users');
      this.users = {};
    }
  }

  private saveUsers(): void {
    try {
      writeFileSync(this.dataPath, JSON.stringify(this.users, null, 2), 'utf-8');
      logger.debug('Saved mock users to file');
    } catch (error) {
      logger.error({ error }, 'Failed to save mock users');
      throw new Error('Failed to persist user data');
    }
  }

  async findById(id: number): Promise<User> {
    const user = this.users[id.toString()];
    if (!user) {
      throw new NotFoundError(`User with ID ${id} not found`);
    }
    return { ...user };
  }

  async create(user: Omit<User, 'id'>): Promise<User> {
    const maxId = Math.max(...Object.keys(this.users).map(Number), 0);
    const newUser: User = {
      id: maxId + 1,
      ...user,
    };

    this.users[newUser.id.toString()] = newUser;
    this.saveUsers();

    logger.info({ userId: newUser.id }, 'Created new user');
    return { ...newUser };
  }

  async exists(id: number): Promise<boolean> {
    return id.toString() in this.users;
  }

  getAllUsers(): UserData {
    return { ...this.users };
  }
}
