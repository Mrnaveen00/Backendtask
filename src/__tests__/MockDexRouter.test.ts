import { MockDexRouter } from '../services/MockDexRouter';
import { DexType, OrderType, OrderStatus } from '../types';

describe('MockDexRouter', () => {
  let router: MockDexRouter;

  beforeEach(() => {
    router = new MockDexRouter();
  });

  test('should return Raydium quote with correct structure', async () => {
    const quote = await router.getRaydiumQuote('SOL', 'USDC', 100);
    
    expect(quote).toHaveProperty('dex', DexType.RAYDIUM);
    expect(quote).toHaveProperty('price');
    expect(quote).toHaveProperty('fee', 0.003);
    expect(quote).toHaveProperty('estimatedOutput');
    expect(quote.price).toBeGreaterThan(0);
    expect(quote.estimatedOutput).toBeGreaterThan(0);
  });

  test('should return Meteora quote with correct structure', async () => {
    const quote = await router.getMeteorQuote('SOL', 'USDC', 100);
    
    expect(quote).toHaveProperty('dex', DexType.METEORA);
    expect(quote).toHaveProperty('price');
    expect(quote).toHaveProperty('fee', 0.002);
    expect(quote).toHaveProperty('estimatedOutput');
    expect(quote.price).toBeGreaterThan(0);
    expect(quote.estimatedOutput).toBeGreaterThan(0);
  });

  test('should return best quote between DEXs', async () => {
    const bestQuote = await router.getBestQuote('SOL', 'USDC', 100);
    
    expect(bestQuote).toHaveProperty('dex');
    expect([DexType.RAYDIUM, DexType.METEORA]).toContain(bestQuote.dex);
    expect(bestQuote.estimatedOutput).toBeGreaterThan(0);
  });

  test('should execute swap successfully', async () => {
    const mockOrder = {
      id: 'test-123',
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: OrderType.MARKET,
      status: OrderStatus.PENDING,
      retryCount: 0,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await router.executeSwap(DexType.RAYDIUM, mockOrder);
    
    expect(result).toHaveProperty('txHash');
    expect(result).toHaveProperty('executedPrice');
    expect(result).toHaveProperty('finalAmount');
    expect(result.txHash).toHaveLength(88);
    expect(result.executedPrice).toBeGreaterThan(0);
    expect(result.finalAmount).toBeGreaterThan(0);
  });

  test('should have price variance between quotes', async () => {
    const quotes = await Promise.all([
      router.getRaydiumQuote('SOL', 'USDC', 100),
      router.getRaydiumQuote('SOL', 'USDC', 100),
      router.getRaydiumQuote('SOL', 'USDC', 100)
    ]);

    const prices = quotes.map(q => q.price);
    const allSame = prices.every(p => p === prices[0]);
    
    expect(allSame).toBe(false);
  });
});
