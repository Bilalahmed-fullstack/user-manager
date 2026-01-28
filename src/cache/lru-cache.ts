import { CacheEntry, CacheStats } from '../types';
import { logger } from '../utils/logger';
import { config } from '../config';

interface LRUNode<T> {
  key: string;
  value: CacheEntry<T>;
  prev: LRUNode<T> | null;
  next: LRUNode<T> | null;
}

export class LRUCache<T> {
  private capacity: number;
  private cache: Map<string, LRUNode<T>>;
  private head: LRUNode<T> | null;
  private tail: LRUNode<T> | null;
  private stats: CacheStats;
  private responseTimes: number[];
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(capacity: number = 1000) {
    this.capacity = capacity;
    this.cache = new Map();
    this.head = null;
    this.tail = null;
    this.stats = {
      hits: 0,
      misses: 0,
      size: 0,
      averageResponseTime: 0,
    };
    this.responseTimes = [];
    this.startCleanupTask();
  }

  private startCleanupTask(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleEntries();
    }, 3600000);
  }

  private cleanupStaleEntries(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const [key, node] of this.cache.entries()) {
      if (node.value.expiresAt < now) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach((key) => this.delete(key));

    if (keysToDelete.length > 0) {
      logger.debug({ count: keysToDelete.length }, 'Cleaned up stale cache entries');
    }
  }

  private addToHead(node: LRUNode<T>): void {
    node.prev = null;
    node.next = this.head;

    if (this.head) {
      this.head.prev = node;
    }

    this.head = node;

    if (!this.tail) {
      this.tail = node;
    }
  }

  private removeNode(node: LRUNode<T>): void {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
  }

  private moveToHead(node: LRUNode<T>): void {
    this.removeNode(node);
    this.addToHead(node);
  }

  get(key: string): T | null {
    const node = this.cache.get(key);
    const startTime = Date.now();

    if (!node) {
      this.stats.misses++;
      this.updateResponseTime(Date.now() - startTime);
      return null;
    }

    if (node.value.expiresAt < Date.now()) {
      this.delete(key);
      this.stats.misses++;
      this.updateResponseTime(Date.now() - startTime);
      return null;
    }

    this.moveToHead(node);
    this.stats.hits++;
    this.updateResponseTime(Date.now() - startTime);
    return node.value.data;
  }

  set(key: string, value: T, ttlSeconds: number = config.cache.ttlSeconds): void {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    const entry: CacheEntry<T> = { data: value, expiresAt };

    let node = this.cache.get(key);

    if (node) {
      node.value = entry;
      this.moveToHead(node);
    } else {
      if (this.cache.size >= this.capacity) {
        if (this.tail) {
          this.cache.delete(this.tail.key);
          this.removeNode(this.tail);
        }
      }

      node = {
        key,
        value: entry,
        prev: null,
        next: null,
      };

      this.addToHead(node);
      this.cache.set(key, node);
    }

    this.stats.size = this.cache.size;
  }

  delete(key: string): boolean {
    const node = this.cache.get(key);
    if (!node) {
      return false;
    }

    this.removeNode(node);
    this.cache.delete(key);
    this.stats.size = this.cache.size;
    return true;
  }

  clear(): void {
    this.cache.clear();
    this.head = null;
    this.tail = null;
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.size = 0;
    this.responseTimes = [];
    logger.info('Cache cleared');
  }

  getStats(): CacheStats {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;

    return {
      ...this.stats,
      hitRate,
      averageResponseTime: this.stats.averageResponseTime,
    };
  }

  private updateResponseTime(time: number): void {
    this.responseTimes.push(time);
    if (this.responseTimes.length > 1000) {
      this.responseTimes.shift();
    }

    const sum = this.responseTimes.reduce((a, b) => a + b, 0);
    this.stats.averageResponseTime = sum / this.responseTimes.length;
  }

  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.clear();
  }
}
