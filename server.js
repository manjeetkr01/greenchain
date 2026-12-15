const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');
const store = require('./data/store');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webmanifest': 'application/manifest+json',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  try {
    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { status: 'ok', service: 'GreenChain API', timestamp: new Date().toISOString() });
    }

    if (pathname === '/api/prices' && req.method === 'GET') {
      const db = store.readDb();
      return sendJson(res, 200, { prices: db.prices });
    }

    if (pathname === '/api/prices' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const db = store.readDb();
      const { recyclerId, materialCategory, newRate, pickupAvailable } = body;
      const recycler = db.recyclers.find((r) => r.recyclerId === recyclerId);
      if (!recycler) return sendJson(res, 404, { error: 'Recycler not found' });

      if (materialCategory && Number(newRate) > 0) {
        if (!recycler.materialsAccepted.includes(materialCategory)) {
          recycler.materialsAccepted.push(materialCategory);
        }
        recycler.offeredRates[materialCategory] = Number(newRate);
        const priceRow = db.prices.find((p) => p.materialCategory === materialCategory);
        if (priceRow) {
          const allRates = db.recyclers
            .map((r) => r.offeredRates[materialCategory])
            .filter((v) => typeof v === 'number');
          priceRow.buyingPrice = Math.round(allRates.reduce((a, b) => a + b, 0) / allRates.length);
          priceRow.recyclerOfferedMax = Math.max(...allRates);
          priceRow.dateTime = new Date().toISOString();
        }
      }
      if (typeof pickupAvailable === 'boolean') {
        recycler.pickupAvailable = pickupAvailable;
      }
      store.writeDb(db);
      return sendJson(res, 200, { message: 'Rates updated', recycler, prices: db.prices });
    }

    if (pathname === '/api/recyclers' && req.method === 'GET') {
      const db = store.readDb();
      return sendJson(res, 200, { recyclers: db.recyclers });
    }

    if (pathname === '/api/recyclers/match' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const db = store.readDb();
      const matches = store.rankRecyclers(db, body.category || 'PCB', Number(body.weightKg) || 1);
      return sendJson(res, 200, { matches });
    }

    if (pathname === '/api/lots' && req.method === 'GET') {
      const db = store.readDb();
      return sendJson(res, 200, { materials: db.materials, transactions: db.transactions, traceability: db.traceability });
    }

    if (pathname === '/api/lots' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const db = store.readDb();
      const result = store.createLotAndHandover(db, body);
      store.writeDb(db);
      return sendJson(res, 201, result);
    }

    if (pathname === '/api/sync' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const items = Array.isArray(body.items) ? body.items : [];
      const db = store.readDb();
      const synced = [];
      for (const item of items) {
        const result = store.createLotAndHandover(db, item);
        synced.push({ lotId: item.lotId, status: result.duplicate ? 'already_synced' : 'synced', result });
      }
      store.writeDb(db);
      return sendJson(res, 200, { syncedCount: synced.length, synced });
    }

    if (pathname === '/api/transactions' && req.method === 'GET') {
      const db = store.readDb();
      return sendJson(res, 200, { transactions: db.transactions, traceability: db.traceability });
    }

    const confirmMatch = pathname.match(/^\/api\/transactions\/([^/]+)\/confirm$/);
    if (confirmMatch && req.method === 'POST') {
      const txnId = decodeURIComponent(confirmMatch[1]);
      const body = await readJsonBody(req);
      const db = store.readDb();
      const txn = db.transactions.find((t) => t.transactionId === txnId);
      if (!txn) return sendJson(res, 404, { error: 'Transaction not found' });

      if (txn.transactionStatus !== 'Confirmed') {
        const finalAmt = Number(body.finalPrice) > 0 ? Number(body.finalPrice) : txn.quotedPrice;
        const prevQuoted = txn.quotedPrice;
        txn.finalPrice = finalAmt;
        txn.paymentMode = body.paymentMode || txn.paymentMode;
        txn.paymentStatus = 'Paid';
        txn.transactionStatus = 'Confirmed';
        txn.anomalyFlag = store.detectPriceAnomaly(db, txn.materialCategory, txn.weightKg, finalAmt);

        const trace = db.traceability.find((tr) => tr.lotId === txn.lotId);
        if (trace) {
          trace.recyclerConfirmed = true;
          trace.status = 'Verified at Authorized Facility';
        }

        const collector = db.collectors.find((c) => c.collectorId === txn.collectorId);
        if (collector) {
          collector.pendingDues = Math.max(0, collector.pendingDues - prevQuoted);
          collector.totalEarnings += finalAmt;
        }
        store.writeDb(db);
      }

      return sendJson(res, 200, { transaction: txn });
    }

    if (pathname.startsWith('/api/collector/') && req.method === 'GET') {
      const collectorId = decodeURIComponent(pathname.replace('/api/collector/', ''));
      const db = store.readDb();
      const collector = db.collectors.find((c) => c.collectorId === collectorId) || db.collectors[0];
      const transactions = db.transactions.filter((t) => t.collectorId === collector.collectorId);
      const traceability = db.traceability.filter((tr) =>
        transactions.some((t) => t.lotId === tr.lotId)
      );
      return sendJson(res, 200, { collector, transactions, traceability });
    }

    if (pathname.startsWith('/api/datasets/') && req.method === 'GET') {
      const name = pathname.replace('/api/datasets/', '');
      const db = store.readDb();
      const allowed = ['materials', 'prices', 'recyclers', 'transactions', 'traceability', 'collectors'];
      if (!allowed.includes(name)) {
        return sendJson(res, 404, { error: 'Dataset not found', available: allowed });
      }
      const rows = db[name];
      if (parsedUrl.searchParams.get('format') === 'csv') {
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${name}-dataset.csv"`,
        });
        return res.end(store.toCsv(rows));
      }
      return sendJson(res, 200, { dataset: name, count: rows.length, rows });
    }

    // Static file serving
    let filePath = pathname === '/' ? '/index.html' : pathname;
    const resolved = path.normalize(path.join(PUBLIC_DIR, filePath));
    if (!resolved.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      const ext = path.extname(resolved);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      return fs.createReadStream(resolved).pipe(res);
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`GreenChain running at http://localhost:${PORT}`);
  });
}

module.exports = server;
