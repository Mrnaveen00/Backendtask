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

describe('OrderService', () => {
  let orderService: OrderService;

  beforeEach(() => {
    orderService = new OrderService();
  });

  afterEach(async () => {
    await orderService.close();
  });

  test('should create order with correct structure', () => {
    const request = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(request);

    expect(order).toHaveProperty('id');
    expect(order.id).toBeTruthy();
    expect(order.tokenIn).toBe('SOL');
    expect(order.tokenOut).toBe('USDC');
    expect(order.amount).toBe(100);
    expect(order.orderType).toBe(OrderType.MARKET);
    expect(order.status).toBe(OrderStatus.PENDING);
    expect(order.retryCount).toBe(0);
  });

  test('should subscribe and receive status updates', (done) => {
    const request = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(request);
    const updates: any[] = [];

    const callback = (update: any) => {
      updates.push(update);
      
      if (update.status === OrderStatus.CONFIRMED || update.status === OrderStatus.FAILED) {
        expect(updates.length).toBeGreaterThan(1);
        expect(updates[0].status).toBe(OrderStatus.PENDING);
        
        if (update.status === OrderStatus.CONFIRMED) {
          expect(update).toHaveProperty('txHash');
          expect(update).toHaveProperty('executedPrice');
        }
        
        orderService.unsubscribeFromStatus(order.id, callback);
        done();
      }
    };

    orderService.subscribeToStatus(order.id, callback);
    orderService.processOrder(order);
  });

  test('should process order through all stages', async () => {
    const request = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(request);
    const statuses: OrderStatus[] = [];

    orderService.subscribeToStatus(order.id, (update) => {
      statuses.push(update.status);
    });

    await orderService.processOrder(order);

    expect(statuses).toContain(OrderStatus.PENDING);
    expect(statuses).toContain(OrderStatus.ROUTING);
    expect(statuses).toContain(OrderStatus.BUILDING);
    expect(statuses).toContain(OrderStatus.SUBMITTED);
  });

  test('should handle multiple concurrent orders', async () => {
    const orders = Array.from({ length: 5 }, (_, i) => 
      orderService.createOrder({
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amount: 100 + i,
        orderType: OrderType.MARKET
      })
    );

    const promises = orders.map(order => orderService.processOrder(order));
    
    await expect(Promise.all(promises)).resolves.not.toThrow();
  });

  test('should unsubscribe from status updates', () => {
    const request = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET
    };

    const order = orderService.createOrder(request);
    const callback = jest.fn();

    orderService.subscribeToStatus(order.id, callback);
    orderService.unsubscribeFromStatus(order.id, callback);
    
    expect(callback).not.toHaveBeenCalled();
  });
});
