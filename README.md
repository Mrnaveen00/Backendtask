# Order Execution Engine

A high-performance DEX order execution engine with WebSocket real-time updates, supporting concurrent order processing with automatic routing between Raydium and Meteora DEXs.

## Architecture Overview

This engine implements a **Market Order** execution system with the following components:

- **Order Service**: Core business logic for order lifecycle management
- **DEX Router**: Price comparison and best execution routing
- **Queue System**: BullMQ-based concurrent processing (10 concurrent, 100/min)
- **WebSocket**: Real-time status streaming
- **Database**: PostgreSQL for order history, Redis for active orders

### Why Market Orders?

Market orders provide immediate execution at current market price, making them ideal for demonstrating DEX routing logic and real-time price comparison. The architecture is extensible:

- **Limit Orders**: Add price monitoring service that watches orderbook and triggers execution when target price is reached
- **Sniper Orders**: Integrate token launch detection service that monitors new liquidity pools and executes instantly on deployment

## Order Lifecycle

```
POST /api/orders/execute
    ↓
pending → routing → building → submitted → confirmed
    ↓         ↓         ↓          ↓          ↓
  Queue   Compare   Create Tx   Send to   Success
          DEX prices           Network    + txHash
```

WebSocket sends updates at each stage.

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **API**: Fastify (with WebSocket support)
- **Queue**: BullMQ + Redis
- **Database**: PostgreSQL
- **Testing**: Jest

## Setup Instructions

### Prerequisites

- Node.js 18+
- Docker & Docker Compose

### Installation

```powershell
npm install
```

### Start Infrastructure

```powershell
docker-compose up -d
```

This starts:
- Redis on port 6379
- PostgreSQL on port 5432

### Environment Configuration

```powershell
cp .env.example .env
```

Edit `.env` if needed (defaults work for Docker setup).

### Run Development Server

```powershell
npm run dev
```

Server starts on `http://localhost:3000`

### Build for Production

```powershell
npm run build
npm start
```

## API Usage

### Execute Order (WebSocket)

Connect to WebSocket endpoint:

```javascript
const ws = new WebSocket('ws://localhost:3000/api/orders/execute');

ws.onopen = () => {
  ws.send(JSON.stringify({
    tokenIn: 'SOL',
    tokenOut: 'USDC',
    amount: 100,
    orderType: 'market'
  }));
};

ws.onmessage = (event) => {
  const update = JSON.parse(event.data);
  console.log(update);
};
```

Status updates:
```json
{"orderId":"abc123","status":"pending","timestamp":"2025-11-24T..."}
{"orderId":"abc123","status":"routing","timestamp":"2025-11-24T..."}
{"orderId":"abc123","status":"building","selectedDex":"raydium","timestamp":"..."}
{"orderId":"abc123","status":"submitted","timestamp":"2025-11-24T..."}
{"orderId":"abc123","status":"confirmed","txHash":"5x7y...","executedPrice":99.85,"timestamp":"..."}
```

### Get Order Details (HTTP)

```bash
curl http://localhost:3000/api/orders/{orderId}
```

### Health Check

```bash
curl http://localhost:3000/api/health
```

Returns queue metrics:
```json
{
  "status": "ok",
  "timestamp": "2025-11-24T...",
  "queue": {
    "waiting": 2,
    "active": 5,
    "completed": 93,
    "failed": 1
  }
}
```

## Testing

### Run All Tests

```powershell
npm test
```

### Run Tests in Watch Mode

```powershell
npm test:watch
```

Test coverage includes:
- DEX router price comparison (5+ tests)
- Order service lifecycle (5+ tests)
- Queue concurrent processing (3+ tests)
- WebSocket status streaming (integration)

### Postman Collection

Import `postman_collection.json` for API testing.

## DEX Routing Logic

The engine queries both Raydium and Meteora simultaneously:

1. **Quote Retrieval**: Parallel requests to both DEXs (~200ms each)
2. **Price Comparison**: Selects DEX with highest estimated output
3. **Execution**: Routes order to winning DEX
4. **Logging**: All routing decisions logged for transparency

Mock implementation simulates:
- Raydium: 0.3% fee, 98-102% price variance
- Meteora: 0.2% fee, 97-102% price variance
- 2-3 second execution time
- 5% random failure rate (triggers retry)

## Error Handling & Retry

- **Exponential Backoff**: 1s, 2s, 4s delays between retries
- **Max Retries**: 3 attempts before failure
- **Failure Persistence**: Error messages stored in PostgreSQL
- **Status Updates**: Failed orders emit `failed` status with error details

## Concurrent Processing

- **Queue Limit**: 10 concurrent order executions
- **Rate Limit**: 100 orders per minute
- **Job Management**: Automatic cleanup (completed: 24h, failed: 7 days)

## Project Structure

```
src/
├── config/           # Configuration management
├── services/
│   ├── MockDexRouter.ts     # DEX price comparison & execution
│   ├── OrderService.ts      # Order lifecycle management
│   ├── OrderQueue.ts        # BullMQ queue processing
│   └── DatabaseService.ts   # PostgreSQL persistence
├── types/            # TypeScript interfaces
├── __tests__/        # Jest test suites
└── index.ts          # Fastify server & routes
```

## Deployment

### Docker Production Build

```powershell
docker build -t order-engine .
docker run -p 3000:3000 --env-file .env order-engine
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | API server port |
| REDIS_HOST | localhost | Redis hostname |
| REDIS_PORT | 6379 | Redis port |
| POSTGRES_HOST | localhost | PostgreSQL hostname |
| POSTGRES_PORT | 5432 | PostgreSQL port |
| MAX_CONCURRENT_ORDERS | 10 | Concurrent execution limit |
| MAX_ORDERS_PER_MINUTE | 100 | Rate limit |
| MAX_RETRY_ATTEMPTS | 3 | Retry attempts before failure |

## Performance Metrics

- **Order Submission**: <50ms
- **DEX Quote Retrieval**: ~400ms (parallel)
- **Total Execution**: 2-3 seconds (mock swap)
- **Throughput**: 100 orders/minute
- **Concurrent Capacity**: 10 simultaneous executions

## Real Devnet Implementation Notes

To upgrade to real Solana devnet execution:

1. Install DEX SDKs:
```powershell
npm install @raydium-io/raydium-sdk-v2 @meteora-ag/dynamic-amm-sdk @solana/web3.js @solana/spl-token
```

2. Replace `MockDexRouter` with real implementations using Raydium/Meteora SDKs
3. Add wallet keypair management
4. Configure Solana RPC endpoints (devnet)
5. Handle wrapped SOL for native token swaps

## License

MIT
