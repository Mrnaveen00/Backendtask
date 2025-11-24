import { DexType, DexQuote, ExecutionResult, Order } from '../types';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export class MockDexRouter {
  private basePrice = 100;

  async getRaydiumQuote(tokenIn: string, tokenOut: string, amount: number): Promise<DexQuote> {
    await sleep(200);
    
    const variance = 0.98 + Math.random() * 0.04;
    const price = this.basePrice * variance;
    const fee = 0.003;
    const estimatedOutput = (amount * price) * (1 - fee);
    
    return {
      dex: DexType.RAYDIUM,
      price,
      fee,
      estimatedOutput
    };
  }

  async getMeteorQuote(tokenIn: string, tokenOut: string, amount: number): Promise<DexQuote> {
    await sleep(200);
    
    const variance = 0.97 + Math.random() * 0.05;
    const price = this.basePrice * variance;
    const fee = 0.002;
    const estimatedOutput = (amount * price) * (1 - fee);
    
    return {
      dex: DexType.METEORA,
      price,
      fee,
      estimatedOutput
    };
  }

  async getBestQuote(tokenIn: string, tokenOut: string, amount: number): Promise<DexQuote> {
    const [raydiumQuote, meteoraQuote] = await Promise.all([
      this.getRaydiumQuote(tokenIn, tokenOut, amount),
      this.getMeteorQuote(tokenIn, tokenOut, amount)
    ]);

    return raydiumQuote.estimatedOutput > meteoraQuote.estimatedOutput 
      ? raydiumQuote 
      : meteoraQuote;
  }

  async executeSwap(dex: DexType, order: Order): Promise<ExecutionResult> {
    await sleep(2000 + Math.random() * 1000);
    
    const shouldFail = Math.random() < 0.05;
    
    if (shouldFail) {
      throw new Error(`Swap execution failed on ${dex}`);
    }
    
    const txHash = this.generateMockTxHash();
    const executedPrice = this.basePrice * (0.99 + Math.random() * 0.02);
    const finalAmount = (order.amount * executedPrice) * (1 - (dex === DexType.RAYDIUM ? 0.003 : 0.002));
    
    return {
      txHash,
      executedPrice,
      finalAmount
    };
  }

  private generateMockTxHash(): string {
    const chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let hash = '';
    for (let i = 0; i < 88; i++) {
      hash += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return hash;
  }
}
