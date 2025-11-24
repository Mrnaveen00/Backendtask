import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10)
  },
  
  postgres: {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
    user: process.env.POSTGRES_USER || 'orderengine',
    password: process.env.POSTGRES_PASSWORD || 'dev_password',
    database: process.env.POSTGRES_DB || 'orders_db'
  },
  
  queue: {
    maxConcurrent: parseInt(process.env.MAX_CONCURRENT_ORDERS || '10', 10),
    maxPerMinute: parseInt(process.env.MAX_ORDERS_PER_MINUTE || '100', 10),
    maxRetries: parseInt(process.env.MAX_RETRY_ATTEMPTS || '3', 10)
  }
};
