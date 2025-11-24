import { MockDexRouter } from '../services/MockDexRouter';
import { OrderService } from '../services/OrderService';
import { DexType, OrderType, OrderStatus } from '../types';

jest.mock('pg', () => {
  const mPool = {
    query: jest.fn().mockResolvedValue({ rows: [] }),
    end: jest.fn()
  };
  return { Pool: jest.fn(() => mPool) };
});

describe('Integration: Complete Order Flow', () => {
  let dexRouter: MockDexRouter;
  let orderService: OrderService;

  beforeEach(() => {
    dexRouter = new MockDexRouter();
    orderService = new OrderService();
  });

  afterEach(async () => {
    await orderService.close();
  });

  test('should complete full order execution flow', async () => {
    const orderRequest = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(orderRequest);
    expect(order.status).toBe(OrderStatus.PENDING);

    const statusUpdates: string[] = [];
    orderService.subscribeToStatus(order.id, (update) => {
      statusUpdates.push(update.status);
    });

    await orderService.processOrder(order);

    expect(statusUpdates).toContain(OrderStatus.PENDING);
    expect(statusUpdates).toContain(OrderStatus.ROUTING);
    expect(statusUpdates).toContain(OrderStatus.BUILDING);
    expect(statusUpdates).toContain(OrderStatus.SUBMITTED);
    
    const finalStatus = statusUpdates[statusUpdates.length - 1];
    expect([OrderStatus.CONFIRMED, OrderStatus.FAILED]).toContain(finalStatus);
  }, 15000);

  test('should select best DEX based on price', async () => {
    const quotes = await Promise.all([
      dexRouter.getRaydiumQuote('SOL', 'USDC', 100),
      dexRouter.getMeteorQuote('SOL', 'USDC', 100)
    ]);

    const bestQuote = await dexRouter.getBestQuote('SOL', 'USDC', 100);
    
    const maxOutput = Math.max(
      quotes[0].estimatedOutput,
      quotes[1].estimatedOutput
    );

    expect(bestQuote.estimatedOutput).toBe(maxOutput);
  });

  test('should handle order execution with selected DEX', async () => {
    const orderRequest = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(orderRequest);
    let selectedDex: DexType | undefined;

    orderService.subscribeToStatus(order.id, (update) => {
      if (update.selectedDex) {
        selectedDex = update.selectedDex;
      }
    });

    await orderService.processOrder(order);

    expect(selectedDex).toBeDefined();
    expect([DexType.RAYDIUM, DexType.METEORA]).toContain(selectedDex!);
  }, 15000);

  test('should generate valid transaction hash on success', async () => {
    const orderRequest = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(orderRequest);
    let txHash: string | undefined;

    orderService.subscribeToStatus(order.id, (update) => {
      if (update.txHash) {
        txHash = update.txHash;
      }
    });

    await orderService.processOrder(order);

    if (txHash) {
      expect(txHash).toHaveLength(88);
      expect(typeof txHash).toBe('string');
    }
  }, 15000);

  test('should include execution price in confirmed status', async () => {
    const orderRequest = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(orderRequest);
    let executedPrice: number | undefined;

    orderService.subscribeToStatus(order.id, (update) => {
      if (update.executedPrice) {
        executedPrice = update.executedPrice;
      }
    });

    await orderService.processOrder(order);

    if (executedPrice) {
      expect(executedPrice).toBeGreaterThan(0);
      expect(typeof executedPrice).toBe('number');
    }
  }, 15000);
});
