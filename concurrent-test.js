const WebSocket = require('ws');

console.log('Testing concurrent order execution...\n');

const createOrder = (id) => {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://localhost:3000/api/orders/execute');
    const updates = [];
    
    ws.on('open', () => {
      console.log(`[Order ${id}] Connected`);
      ws.send(JSON.stringify({
        tokenIn: 'SOL',
        tokenOut: 'USDC',
        amount: 100 + id * 10,
        orderType: 'market'
      }));
    });
    
    ws.on('message', (data) => {
      const update = JSON.parse(data.toString());
      updates.push(update);
      
      if (update.status) {
        console.log(`[Order ${id}] Status: ${update.status}${update.selectedDex ? ` (${update.selectedDex})` : ''}`);
      }
      
      if (update.status === 'confirmed') {
        console.log(`[Order ${id}] ✓ Confirmed - TxHash: ${update.txHash.substring(0, 16)}...`);
        ws.close();
        resolve(updates);
      } else if (update.status === 'failed') {
        console.log(`[Order ${id}] ✗ Failed - ${update.error}`);
        ws.close();
        resolve(updates);
      }
    });
    
    ws.on('error', (error) => {
      console.error(`[Order ${id}] Error:`, error.message);
      reject(error);
    });
  });
};

const runTest = async () => {
  console.log('Submitting 5 concurrent orders...\n');
  
  const startTime = Date.now();
  
  const promises = [];
  for (let i = 1; i <= 5; i++) {
    promises.push(createOrder(i));
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  const results = await Promise.all(promises);
  const endTime = Date.now();
  
  console.log('\n=== Test Complete ===');
  console.log(`Total time: ${((endTime - startTime) / 1000).toFixed(2)}s`);
  console.log(`Orders processed: ${results.length}`);
  console.log(`Average time per order: ${((endTime - startTime) / results.length / 1000).toFixed(2)}s`);
  
  const confirmed = results.filter(r => r[r.length - 1].status === 'confirmed').length;
  const failed = results.filter(r => r[r.length - 1].status === 'failed').length;
  
  console.log(`✓ Confirmed: ${confirmed}`);
  console.log(`✗ Failed: ${failed}`);
  
  process.exit(0);
};

runTest().catch(console.error);
