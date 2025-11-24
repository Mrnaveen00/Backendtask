# DEPLOYMENT.md

## Deployment Guide

### Free Hosting Options

#### Option 1: Railway.app (Recommended)

1. **Sign up**: https://railway.app
2. **Create New Project** → **Deploy from GitHub**
3. **Add PostgreSQL** and **Redis** from Railway marketplace
4. **Environment Variables**: Railway auto-configures DATABASE_URL and REDIS_URL
5. **Custom Domain**: Available on free tier

Railway automatically detects Node.js and runs `npm start`.

#### Option 2: Render.com

1. **Sign up**: https://render.com
2. **New Web Service** → Connect GitHub repo
3. **Add PostgreSQL** and **Redis** instances
4. **Build Command**: `npm install && npm run build`
5. **Start Command**: `npm start`

#### Option 3: Fly.io

1. **Install Fly CLI**: https://fly.io/docs/hands-on/install-flyctl/
2. **Deploy**:
```powershell
fly launch
fly postgres create
fly redis create
fly deploy
```

### Environment Configuration

Set these variables in your hosting platform:

```
PORT=3000
NODE_ENV=production
REDIS_HOST=<provided-by-host>
REDIS_PORT=<provided-by-host>
POSTGRES_HOST=<provided-by-host>
POSTGRES_PORT=<provided-by-host>
POSTGRES_USER=<provided-by-host>
POSTGRES_PASSWORD=<provided-by-host>
POSTGRES_DB=<provided-by-host>
MAX_CONCURRENT_ORDERS=10
MAX_ORDERS_PER_MINUTE=100
MAX_RETRY_ATTEMPTS=3
```

### GitHub Repository Setup

1. **Initialize Git**:
```powershell
git init
git add .
git commit -m "Initial commit: Order Execution Engine"
```

2. **Create GitHub repo**: https://github.com/new

3. **Push code**:
```powershell
git remote add origin https://github.com/yourusername/order-execution-engine.git
git branch -M main
git push -u origin main
```

### Video Recording Setup

#### Tools:
- **OBS Studio** (free): https://obsproject.com/
- **Loom** (free tier): https://www.loom.com/
- **ShareX** (Windows): https://getsharex.com/

#### Video Script (1-2 minutes):

**00:00-00:15** - Introduction
```
"Order Execution Engine with DEX routing and WebSocket updates"
Show README.md with architecture diagram
```

**00:15-00:30** - Submit Multiple Orders
```
Open Postman, show collection
Submit 3-5 orders simultaneously
Show 201 responses with orderIds
```

**00:30-01:00** - Real-time Updates
```
Split screen: Postman + Terminal/Browser WebSocket client
Show status updates streaming:
  - pending → routing → building → submitted → confirmed
Highlight DEX selection (raydium/meteora) in logs
```

**01:00-01:20** - Queue Processing
```
Call GET /api/health endpoint
Show queue metrics:
  - waiting: 2
  - active: 5
  - completed: 48
Demonstrate concurrent processing
```

**01:20-01:45** - Routing Decisions
```
Show server logs with DEX price comparisons:
  "Raydium quote: 99.85 USDC"
  "Meteora quote: 100.12 USDC"
  "Selected: Meteora (better price)"
```

**01:45-02:00** - Completion
```
Show all 5 orders confirmed
Display transaction hashes
Explain extensibility to limit/sniper orders
```

### YouTube Upload

1. **Title**: "Order Execution Engine - DEX Router with WebSocket Updates"
2. **Description**:
```
High-performance order execution engine built with Node.js + TypeScript.

Features:
✅ Market order execution
✅ Dual DEX routing (Raydium/Meteora)
✅ Real-time WebSocket updates
✅ Concurrent processing (10 orders, 100/min)
✅ Exponential backoff retry logic

Tech Stack: Fastify, BullMQ, Redis, PostgreSQL

GitHub: [your-repo-url]
Live Demo: [your-deployment-url]

Timestamps:
0:00 Introduction
0:15 Submit orders
0:30 WebSocket updates
1:00 Queue metrics
1:20 DEX routing
1:45 Results
```

3. **Visibility**: Unlisted (shareable link)
4. **Tags**: typescript, nodejs, dex, blockchain, websocket, api

### Testing Deployment

After deployment, update Postman collection:

1. Replace `localhost:3000` with your public URL
2. Test WebSocket connection: `wss://your-app.railway.app/api/orders/execute`
3. Verify health endpoint: `https://your-app.railway.app/api/health`

### Final Checklist

- [ ] Code pushed to GitHub with clean commits
- [ ] Deployed to free hosting (Railway/Render/Fly.io)
- [ ] Public URL added to README.md
- [ ] Postman collection updated with public URL
- [ ] Video recorded and uploaded to YouTube (unlisted)
- [ ] YouTube link added to README.md
- [ ] All endpoints tested on production
- [ ] Redis and PostgreSQL connected
- [ ] WebSocket connections working
- [ ] Queue processing verified (submit 5 orders)
- [ ] Documentation complete (README + SETUP + DEPLOYMENT)
