import Fastify from 'fastify';
import websocket from '@fastify/websocket';
import { config } from './config';
import { OrderService } from './services/OrderService';
import { OrderQueue } from './services/OrderQueue';
import { OrderRequest, OrderType } from './types';

const fastify = Fastify({
  logger: true
});

fastify.register(websocket);

const orderService = new OrderService();
const orderQueue = new OrderQueue(orderService);

fastify.post<{ Body: OrderRequest }>('/api/orders/execute', {
  schema: {
    body: {
      type: 'object',
      required: ['tokenIn', 'tokenOut', 'amount', 'orderType'],
      properties: {
        tokenIn: { type: 'string' },
        tokenOut: { type: 'string' },
        amount: { type: 'number' },
        orderType: { type: 'string', enum: Object.values(OrderType) }
      }
    }
  },
  websocket: true
}, async (connection, request) => {
  const orderRequest = request.body;
  const order = orderService.createOrder(orderRequest);

  connection.socket.send(JSON.stringify({
    orderId: order.id,
    message: 'Order created successfully'
  }));

  const statusCallback = (update: any) => {
    if (connection.socket.readyState === 1) {
      connection.socket.send(JSON.stringify(update));
    }
  };

  orderService.subscribeToStatus(order.id, statusCallback);

  connection.socket.on('close', () => {
    orderService.unsubscribeFromStatus(order.id, statusCallback);
  });

  await orderQueue.addOrder(order);
});

fastify.get('/api/orders/:orderId', async (request, reply) => {
  const { orderId } = request.params as { orderId: string };
  const order = await orderService.getOrder(orderId);
  
  if (!order) {
    return reply.status(404).send({ error: 'Order not found' });
  }
  
  return order;
});

fastify.get('/api/health', async () => {
  const metrics = await orderQueue.getQueueMetrics();
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    queue: metrics
  };
});

const start = async () => {
  try {
    await fastify.listen({ 
      port: config.port, 
      host: '0.0.0.0' 
    });
    console.log(`Server running on port ${config.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

const shutdown = async () => {
  await orderQueue.close();
  await orderService.close();
  await fastify.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start();
