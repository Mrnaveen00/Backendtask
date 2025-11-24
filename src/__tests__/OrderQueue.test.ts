import { OrderQueue } from '../services/OrderQueue';
import { OrderService } from '../services/OrderService';
import { OrderType, OrderStatus } from '../types';

jest.setTimeout(30000);

jest.mock('pg', () => {
  const mPool = {
    query: jest.fn().mockResolvedValue({ rows: [] }),
    end: jest.fn()
  };
  return { Pool: jest.fn(() => mPool) };
});

describe('OrderQueue', () => {
  let orderQueue: OrderQueue;
  let orderService: OrderService;

  beforeEach(() => {
    orderService = new OrderService();
    orderQueue = new OrderQueue(orderService);
  });

  afterEach(async () => {
    await orderQueue.close();
    await orderService.close();
  });

  test('should add order to queue', async () => {
    const order = orderService.createOrder({
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    });

    await expect(orderQueue.addOrder(order)).resolves.not.toThrow();
  });

  test('should get queue metrics', async () => {
    const metrics = await orderQueue.getQueueMetrics();

    expect(metrics).toHaveProperty('waiting');
    expect(metrics).toHaveProperty('active');
    expect(metrics).toHaveProperty('completed');
    expect(metrics).toHaveProperty('failed');
    expect(typeof metrics.waiting).toBe('number');
    expect(typeof metrics.active).toBe('number');
  });

  test('should process multiple orders concurrently', async () => {
    const orders = Array.from({ length: 10 }, (_, i) =>
      orderService.createOrder({
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amount: 100 + i,
        orderType: OrderType.MARKET
      })
    );

    for (const order of orders) {
      await orderQueue.addOrder(order);
    }

    await new Promise(resolve => setTimeout(resolve, 15000));

    const metrics = await orderQueue.getQueueMetrics();
    expect(metrics.completed + metrics.failed).toBeGreaterThan(0);
  });
});
