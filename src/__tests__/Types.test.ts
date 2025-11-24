import { OrderType, OrderStatus, DexType } from '../types';

describe('Types', () => {
  test('OrderType enum should have correct values', () => {
    expect(OrderType.MARKET).toBe('market');
    expect(OrderType.LIMIT).toBe('limit');
    expect(OrderType.SNIPER).toBe('sniper');
  });

  test('OrderStatus enum should have correct values', () => {
    expect(OrderStatus.PENDING).toBe('pending');
    expect(OrderStatus.ROUTING).toBe('routing');
    expect(OrderStatus.BUILDING).toBe('building');
    expect(OrderStatus.SUBMITTED).toBe('submitted');
    expect(OrderStatus.CONFIRMED).toBe('confirmed');
    expect(OrderStatus.FAILED).toBe('failed');
  });

  test('DexType enum should have correct values', () => {
    expect(DexType.RAYDIUM).toBe('raydium');
    expect(DexType.METEORA).toBe('meteora');
  });
});
