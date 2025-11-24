export enum OrderType {
  MARKET = 'market',
  LIMIT = 'limit',
  SNIPER = 'sniper'
}

export enum OrderStatus {
  PENDING = 'pending',
  ROUTING = 'routing',
  BUILDING = 'building',
  SUBMITTED = 'submitted',
  CONFIRMED = 'confirmed',
  FAILED = 'failed'
}

export enum DexType {
  RAYDIUM = 'raydium',
  METEORA = 'meteora'
}

export interface Order {
  id: string;
  tokenIn: string;
  tokenOut: string;
  amount: number;
  orderType: OrderType;
  status: OrderStatus;
  selectedDex?: DexType;
  executedPrice?: number;
  txHash?: string;
  errorMessage?: string;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface DexQuote {
  dex: DexType;
  price: number;
  fee: number;
  estimatedOutput: number;
}

export interface ExecutionResult {
  txHash: string;
  executedPrice: number;
  finalAmount: number;
}

export interface OrderRequest {
  tokenIn: string;
  tokenOut: string;
  amount: number;
  orderType: OrderType;
}

export interface StatusUpdate {
  orderId: string;
  status: OrderStatus;
  selectedDex?: DexType;
  executedPrice?: number;
  txHash?: string;
  error?: string;
  timestamp: Date;
}
