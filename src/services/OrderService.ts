import { nanoid } from 'nanoid';
import { Order, OrderRequest, OrderStatus, OrderType, StatusUpdate } from '../types';
import { MockDexRouter } from './MockDexRouter';
import { DatabaseService } from './DatabaseService';
import { config } from '../config';

type StatusCallback = (update: StatusUpdate) => void;

export class OrderService {
  private dexRouter: MockDexRouter;
  private database: DatabaseService;
  private statusCallbacks: Map<string, StatusCallback[]>;

  constructor() {
    this.dexRouter = new MockDexRouter();
    this.database = new DatabaseService();
    this.statusCallbacks = new Map();
  }

  createOrder(request: OrderRequest): Order {
    return {
      id: nanoid(),
      tokenIn: request.tokenIn,
      tokenOut: request.tokenOut,
      amount: request.amount,
      orderType: request.orderType,
      status: OrderStatus.PENDING,
      retryCount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  subscribeToStatus(orderId: string, callback: StatusCallback): void {
    if (!this.statusCallbacks.has(orderId)) {
      this.statusCallbacks.set(orderId, []);
    }
    this.statusCallbacks.get(orderId)!.push(callback);
  }

  unsubscribeFromStatus(orderId: string, callback: StatusCallback): void {
    const callbacks = this.statusCallbacks.get(orderId);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
      if (callbacks.length === 0) {
        this.statusCallbacks.delete(orderId);
      }
    }
  }

  private async updateStatus(order: Order, status: OrderStatus, additionalData?: Partial<Order>): Promise<void> {
    order.status = status;
    order.updatedAt = new Date();
    
    if (additionalData) {
      Object.assign(order, additionalData);
    }

    await this.database.saveOrder(order);

    const update: StatusUpdate = {
      orderId: order.id,
      status,
      timestamp: new Date(),
      selectedDex: order.selectedDex,
      executedPrice: order.executedPrice,
      txHash: order.txHash,
      error: order.errorMessage
    };

    const callbacks = this.statusCallbacks.get(order.id);
    if (callbacks) {
      callbacks.forEach(cb => cb(update));
    }
  }

  async processOrder(order: Order): Promise<void> {
    try {
      await this.updateStatus(order, OrderStatus.PENDING);
      await this.executeWithRetry(order);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.updateStatus(order, OrderStatus.FAILED, { errorMessage });
    }
  }

  private async executeWithRetry(order: Order): Promise<void> {
    const maxRetries = config.queue.maxRetries;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        if (attempt > 0) {
          const backoffMs = Math.pow(2, attempt - 1) * 1000;
          await new Promise(resolve => setTimeout(resolve, backoffMs));
          order.retryCount = attempt;
        }

        await this.executeOrderSteps(order);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        
        if (attempt === maxRetries) {
          throw new Error(`Failed after ${maxRetries} retries: ${lastError.message}`);
        }
      }
    }
  }

  private async executeOrderSteps(order: Order): Promise<void> {
    await this.updateStatus(order, OrderStatus.ROUTING);
    
    const bestQuote = await this.dexRouter.getBestQuote(
      order.tokenIn,
      order.tokenOut,
      order.amount
    );

    await this.updateStatus(order, OrderStatus.BUILDING, {
      selectedDex: bestQuote.dex
    });

    await this.updateStatus(order, OrderStatus.SUBMITTED);

    const result = await this.dexRouter.executeSwap(bestQuote.dex, order);

    await this.updateStatus(order, OrderStatus.CONFIRMED, {
      executedPrice: result.executedPrice,
      txHash: result.txHash
    });
  }

  async getOrder(orderId: string): Promise<Order | null> {
    return this.database.getOrder(orderId);
  }

  async close(): Promise<void> {
    await this.database.close();
  }
}
