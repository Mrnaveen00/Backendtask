import WebSocket from 'ws';

const testWebSocketConnection = () => {
  console.log('Connecting to WebSocket...');
  
  const ws = new WebSocket('ws://localhost:3000/api/orders/execute');

  ws.on('open', () => {
    console.log('✓ Connected to WebSocket');
    
    const order = {
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100,
      orderType: 'market'
    };
    
    console.log('Sending order:', order);
    ws.send(JSON.stringify(order));
  });

  ws.on('message', (data: Buffer) => {
    const update = JSON.parse(data.toString());
    console.log('Status update:', update);
    
    if (update.status === 'confirmed' || update.status === 'failed') {
      console.log('✓ Order processing complete');
      ws.close();
    }
  });

  ws.on('error', (error) => {
    console.error('✗ WebSocket error:', error.message);
  });

  ws.on('close', () => {
    console.log('Connection closed');
    process.exit(0);
  });
};

testWebSocketConnection();
