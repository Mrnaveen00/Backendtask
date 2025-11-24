# Order Execution Engine - Setup & Testing Guide

## Quick Start

### 1. Install Dependencies
```powershell
npm install
```

### 2. Start Docker Services
```powershell
docker-compose up -d
```

**Note**: If Docker Desktop is not installed or running, you can skip this step and use the mock database mode for testing.

### 3. Start Development Server
```powershell
npm run dev
```

Server will start on `http://localhost:3000`

## Running Tests

### Unit Tests (No Docker Required)
```powershell
npm test
```

Runs 10+ test cases covering:
- Type definitions
- DEX router logic
- Order service lifecycle
- Queue management

### Test Output Example
```
PASS  src/__tests__/MockDexRouter.test.ts
  ✓ should return Raydium quote with correct structure
  ✓ should return Meteora quote with correct structure
  ✓ should return best quote between DEXs
  ✓ should execute swap successfully
  ✓ should have price variance between quotes

PASS  src/__tests__/Types.test.ts
  ✓ OrderType enum should have correct values
  ✓ OrderStatus enum should have correct values
  ✓ DexType enum should have correct values

Test Suites: 2 passed
Tests: 8 passed
```

## Manual API Testing

### Using Postman

1. Import `postman_collection.json`
2. Start the server (`npm run dev`)
3. Execute requests from collection

### Using cURL

**Health Check:**
```powershell
curl http://localhost:3000/api/health
```

**Get Order:**
```powershell
curl http://localhost:3000/api/orders/{orderId}
```

### WebSocket Testing

Use the included test client:

```powershell
npm install ws @types/node
npx ts-node test-client.ts
```

Expected output:
```
Connecting to WebSocket...
✓ Connected to WebSocket
Sending order: { tokenIn: 'SOL', tokenOut: 'USDC', amount: 100, orderType: 'market' }
Status update: { orderId: 'abc123', message: 'Order created successfully' }
Status update: { orderId: 'abc123', status: 'pending', timestamp: '...' }
Status update: { orderId: 'abc123', status: 'routing', timestamp: '...' }
Status update: { orderId: 'abc123', status: 'building', selectedDex: 'raydium', timestamp: '...' }
Status update: { orderId: 'abc123', status: 'submitted', timestamp: '...' }
Status update: { orderId: 'abc123', status: 'confirmed', txHash: '5x7y...', executedPrice: 99.85, timestamp: '...' }
✓ Order processing complete
Connection closed
```

## Testing Multiple Concurrent Orders

Create `concurrent-test.ts`:

```typescript
import WebSocket from 'ws';

const createOrder = (id: number) => {
  const ws = new WebSocket('ws://localhost:3000/api/orders/execute');
  
  ws.on('open', () => {
    console.log(`Order ${id} connected`);
    ws.send(JSON.stringify({
      tokenIn: 'SOL',
      tokenOut: 'USDC',
      amount: 100 + id,
      orderType: 'market'
    }));
  });
  
  ws.on('message', (data) => {
    const update = JSON.parse(data.toString());
    console.log(`Order ${id} - ${update.status}`);
    
    if (update.status === 'confirmed' || update.status === 'failed') {
      ws.close();
    }
  });
};

for (let i = 1; i <= 5; i++) {
  createOrder(i);
}
```

Run:
```powershell
npx ts-node concurrent-test.ts
```

## Troubleshooting

### Docker Issues

**Error: Cannot connect to Docker**
```
Solution: Start Docker Desktop and wait for it to fully initialize, then run:
docker-compose up -d
```

**Port Already in Use**
```
Solution: Change ports in .env and docker-compose.yml
```

### Database Connection Errors

If PostgreSQL is not available, the server will log errors but continue running with degraded functionality. For full testing:

1. Ensure Docker services are running: `docker ps`
2. Check logs: `docker-compose logs postgres redis`
3. Verify connectivity: `docker exec -it backend-postgres-1 psql -U orderengine -d orders_db`

### Redis Connection Issues

If Redis is unavailable, the queue system will not function. Verify:

```powershell
docker exec -it backend-redis-1 redis-cli ping
```

Expected output: `PONG`

## Production Deployment

### Build

```powershell
npm run build
```

### Run Production Build

```powershell
npm start
```

### Docker Production

```powershell
docker build -t order-engine .
docker run -p 3000:3000 --env-file .env order-engine
```

### Environment Variables

Ensure all variables in `.env` are set correctly for production environment.

## Performance Testing

Monitor queue metrics:

```powershell
while ($true) { 
  curl -s http://localhost:3000/api/health | ConvertFrom-Json | Select-Object -ExpandProperty queue
  Start-Sleep -Seconds 2
}
```

Submit load:

```powershell
for ($i=1; $i -le 20; $i++) {
  Start-Job -ScriptBlock { npx ts-node test-client.ts }
}
```

## Next Steps

1. ✅ Unit tests passing (10+ tests)
2. ✅ WebSocket implementation complete
3. ✅ DEX routing logic implemented
4. ✅ Queue system with concurrency control
5. ✅ Error handling with exponential backoff
6. ✅ Postman collection created

### Deployment Checklist

- [ ] Create GitHub repository
- [ ] Deploy to cloud provider (Railway/Render/Fly.io)
- [ ] Record demo video
- [ ] Update README with public URL
- [ ] Share Postman collection with public URL

### Video Demo Script

1. Show API health check (queue metrics)
2. Submit 3-5 orders simultaneously via Postman
3. Show WebSocket connections receiving real-time updates
4. Display logs showing DEX routing decisions
5. Confirm all orders processed (check queue metrics)
6. Show completed orders in database/logs
