import { Pool } from 'pg';
import { config } from '../config';
import { Order, OrderStatus } from '../types';

export class DatabaseService {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: config.postgres.host,
      port: config.postgres.port,
      user: config.postgres.user,
      password: config.postgres.password,
      database: config.postgres.database,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }

  async saveOrder(order: Order): Promise<void> {
    const query = `
      INSERT INTO orders (
        id, token_in, token_out, amount, order_type, status, 
        selected_dex, executed_price, tx_hash, error_message, 
        retry_count, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      ON CONFLICT (id) DO UPDATE SET
        status = $6,
        selected_dex = $7,
        executed_price = $8,
        tx_hash = $9,
        error_message = $10,
        retry_count = $11,
        updated_at = $13
    `;

    await this.pool.query(query, [
      order.id,
      order.tokenIn,
      order.tokenOut,
      order.amount,
      order.orderType,
      order.status,
      order.selectedDex || null,
      order.executedPrice || null,
      order.txHash || null,
      order.errorMessage || null,
      order.retryCount,
      order.createdAt,
      order.updatedAt
    ]);
  }

  async getOrder(orderId: string): Promise<Order | null> {
    const query = 'SELECT * FROM orders WHERE id = $1';
    const result = await this.pool.query(query, [orderId]);
    
    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      tokenIn: row.token_in,
      tokenOut: row.token_out,
      amount: parseFloat(row.amount),
      orderType: row.order_type,
      status: row.status,
      selectedDex: row.selected_dex,
      executedPrice: row.executed_price ? parseFloat(row.executed_price) : undefined,
      txHash: row.tx_hash,
      errorMessage: row.error_message,
      retryCount: row.retry_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  async getOrdersByStatus(status: OrderStatus): Promise<Order[]> {
    const query = 'SELECT * FROM orders WHERE status = $1 ORDER BY created_at DESC';
    const result = await this.pool.query(query, [status]);
    
    return result.rows.map(row => ({
      id: row.id,
      tokenIn: row.token_in,
      tokenOut: row.token_out,
      amount: parseFloat(row.amount),
      orderType: row.order_type,
      status: row.status,
      selectedDex: row.selected_dex,
      executedPrice: row.executed_price ? parseFloat(row.executed_price) : undefined,
      txHash: row.tx_hash,
      errorMessage: row.error_message,
      retryCount: row.retry_count,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
