import { Queue, Worker, Job } from 'bullmq';
import Redis from 'ioredis';
import { config } from '../config';
import { Order } from '../types';
import { OrderService } from './OrderService';

export class OrderQueue {
  private queue: Queue;
  private worker: Worker;
  private orderService: OrderService;
  private connection: Redis;

  constructor(orderService: OrderService) {
    this.orderService = orderService;
    
    this.connection = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      maxRetriesPerRequest: null
    });

    this.queue = new Queue('order-execution', {
      connection: this.connection,
      defaultJobOptions: {
        attempts: 1,
        removeOnComplete: {
          count: 1000,
          age: 24 * 3600
        },
        removeOnFail: {
          count: 5000,
          age: 7 * 24 * 3600
        }
      }
    });

    this.worker = new Worker(
      'order-execution',
      async (job: Job<Order>) => {
        await this.orderService.processOrder(job.data);
      },
      {
        connection: this.connection,
        concurrency: config.queue.maxConcurrent,
        limiter: {
          max: config.queue.maxPerMinute,
          duration: 60000
        }
      }
    );

    this.worker.on('completed', (job) => {
      console.log(`Order ${job.data.id} completed`);
    });

    this.worker.on('failed', (job, err) => {
      console.error(`Order ${job?.data?.id} failed:`, err.message);
    });
  }

  async addOrder(order: Order): Promise<void> {
    await this.queue.add('execute', order, {
      jobId: order.id
    });
  }

  async close(): Promise<void> {
    await this.worker.close();
    await this.queue.close();
    await this.connection.quit();
  }

  async getQueueMetrics() {
    const [waiting, active, completed, failed] = await Promise.all([
      this.queue.getWaitingCount(),
      this.queue.getActiveCount(),
      this.queue.getCompletedCount(),
      this.queue.getFailedCount()
    ]);

    return { waiting, active, completed, failed };
  }
}
