import { logger } from '../utils/logger';
import { config } from '../config';

type Task<T> = () => Promise<T>;

interface QueueItem<T> {
  task: Task<T>;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
}

export class AsyncQueue<T> {
  private queue: QueueItem<T>[] = [];
  private processing = false;
  private maxConcurrency: number;
  private activeWorkers = 0;

  constructor(maxConcurrency: number = 5) {
    this.maxConcurrency = maxConcurrency;
  }

  async enqueue(task: Task<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.process();
    });
  }

  private async process(): Promise<void> {
    if (this.processing || this.activeWorkers >= this.maxConcurrency) {
      return;
    }

    if (this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0 && this.activeWorkers < this.maxConcurrency) {
      const item = this.queue.shift();
      if (!item) break;

      this.activeWorkers++;
      this.executeTask(item)
        .then(() => {
          this.activeWorkers--;
          this.processing = false;
          this.process();
        })
        .catch(() => {
          this.activeWorkers--;
          this.processing = false;
          this.process();
        });
    }

    this.processing = false;
  }

  private async executeTask(item: QueueItem<T>): Promise<void> {
    try {
      const result = await item.task();
      item.resolve(result);
    } catch (error) {
      logger.error({ error }, 'Task execution failed');
      item.reject(error instanceof Error ? error : new Error('Task execution failed'));
    }
  }

  getQueueSize(): number {
    return this.queue.length;
  }

  getActiveWorkers(): number {
    return this.activeWorkers;
  }
}

export class DatabaseSimulator {
  private queue: AsyncQueue<any>;

  constructor() {
    this.queue = new AsyncQueue(5);
  }

  async fetchUser(userId: number): Promise<any> {
    return this.queue.enqueue(async () => {
      await this.simulateDelay();
      return { id: userId };
    });
  }

  private async simulateDelay(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, config.database.mockDelayMs);
    });
  }
}
