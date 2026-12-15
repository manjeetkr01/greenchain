const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const server = require('../server');

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

async function run() {
  const backup = fs.existsSync(DB_PATH) ? fs.readFileSync(DB_PATH, 'utf8') : null;

  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    // 1. Static HTML
    const homeRes = await fetch(`${base}/`);
    assert.strictEqual(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert(homeHtml.includes('GreenChain'));

    // 2. Health & Prices
    const health = await fetch(`${base}/api/health`).then((r) => r.json());
    assert.strictEqual(health.status, 'ok');

    const prices = await fetch(`${base}/api/prices`).then((r) => r.json());
    assert(Array.isArray(prices.prices) && prices.prices.length >= 7);

    // 3. Recycler Match
    const matchRes = await fetch(`${base}/api/recyclers/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'PCB', weightKg: 3 }),
    }).then((r) => r.json());
    assert(matchRes.matches.length >= 2);

    // 4. Create Lot + Handover
    const lotRes = await fetch(`${base}/api/lots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lotId: 'LOT-TEST-001',
        category: 'PCB',
        weightKg: 2,
        quotedPrice: 1160,
        recyclerId: 'REC-AUTH-01',
        paymentMode: 'Cash',
      }),
    });
    assert.strictEqual(lotRes.status, 201);
    const lotData = await lotRes.json();
    assert.strictEqual(lotData.duplicate, false);

    // 5. Offline Batch Sync
    const syncData = await fetch(`${base}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            lotId: 'LOT-TEST-002',
            category: 'Cables',
            weightKg: 4,
            quotedPrice: 1460,
            recyclerId: 'REC-AUTH-01',
            paymentMode: 'Cash',
          },
        ],
      }),
    }).then((r) => r.json());
    assert.strictEqual(syncData.syncedCount, 1);

    // 6. Confirm Handover
    const confirmData = await fetch(`${base}/api/transactions/${lotData.transaction.transactionId}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ finalPrice: 1160, paymentMode: 'Cash' }),
    }).then((r) => r.json());
    assert.strictEqual(confirmData.transaction.transactionStatus, 'Confirmed');

    // 7. CSV Dataset Export
    const csvRes = await fetch(`${base}/api/datasets/transactions?format=csv`);
    assert.strictEqual(csvRes.status, 200);
    const csvText = await csvRes.text();
    assert(csvText.includes('LOT-TEST-001'));

    console.log('ALL VERIFICATION CHECKS PASSED');
  } finally {
    server.close();
    if (backup !== null) {
      fs.writeFileSync(DB_PATH, backup, 'utf8');
    } else if (fs.existsSync(DB_PATH)) {
      fs.unlinkSync(DB_PATH);
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
