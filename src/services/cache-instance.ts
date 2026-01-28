import { LRUCache } from '../cache/lru-cache';
import { User } from '../types';

let cacheInstance: LRUCache<User> | null = null;

export const getCacheInstance = (): LRUCache<User> => {
  if (!cacheInstance) {
    cacheInstance = new LRUCache<User>(1000);
  }
  return cacheInstance;
};
