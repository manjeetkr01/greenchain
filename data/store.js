const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DB_PATH = path.join(__dirname, 'db.json');
const DATASETS_DIR = path.join(__dirname, '..', 'datasets');
const DATASET_NAMES = ['materials', 'prices', 'recyclers', 'transactions', 'traceability', 'collectors'];

const MATERIAL_CATALOG = [
  {
    category: 'PCB',
    subCategory: 'Printed Circuit Boards (Motherboard/Mobile)',
    unit: 'kg',
    minRate: 420,
    maxRate: 680,
    avgRate: 550,
    hazardLevel: 'High (Heavy Metals / Acid Leach Risk)',
    trend: 'up',
  },
  {
    category: 'Cables',
    subCategory: 'Insulated Copper & Data Cables',
    unit: 'kg',
    minRate: 280,
    maxRate: 410,
    avgRate: 345,
    hazardLevel: 'High (Dioxin Risk if Burned)',
    trend: 'up',
  },
  {
    category: 'Batteries',
    subCategory: 'Li-ion & Lead-Acid E-Waste Batteries',
    unit: 'kg',
    minRate: 110,
    maxRate: 190,
    avgRate: 150,
    hazardLevel: 'Critical (Fire & Acid Hazard)',
    trend: 'stable',
  },
  {
    category: 'Motors',
    subCategory: 'Motors & Magnet-Bearing Assemblies',
    unit: 'kg',
    minRate: 190,
    maxRate: 310,
    avgRate: 250,
    hazardLevel: 'Medium (Rare-Earth Neodymium Recovery)',
    trend: 'up',
  },
  {
    category: 'LCD',
    subCategory: 'LCD / LED Display Panels',
    unit: 'kg',
    minRate: 65,
    maxRate: 120,
    avgRate: 92,
    hazardLevel: 'Medium (Indium & Mercury Backlight)',
    trend: 'down',
  },
  {
    category: 'CRT',
    subCategory: 'CRT Monitors & TVs',
    unit: 'kg',
    minRate: 28,
    maxRate: 52,
    avgRate: 40,
    hazardLevel: 'Critical (Leaded Glass & Phosphor)',
    trend: 'down',
  },
  {
    category: 'Plastics',
    subCategory: 'Mixed E-Waste ABS/HIPS Plastics',
    unit: 'kg',
    minRate: 24,
    maxRate: 45,
    avgRate: 34,
    hazardLevel: 'Low (Brominated Flame Retardants)',
    trend: 'stable',
  },
];

function createInitialData() {
  const now = new Date().toISOString();
  return {
    collectors: [
      {
        collectorId: 'COL-MH-101',
        preferredLanguage: 'mr',
        operatingLocation: 'Pune - Pimpri-Chinchwad',
        totalLots: 2,
        totalEarnings: 3560,
        pendingDues: 950,
      },
    ],
    recyclers: [
      {
        recyclerId: 'REC-AUTH-01',
        name: 'Sahyadri E-Waste Recyclers Pvt. Ltd.',
        location: 'Bhosari MIDC, Pune',
        lat: 18.6298,
        lng: 73.8475,
        distanceKm: 3.2,
        materialsAccepted: ['PCB', 'Cables', 'Batteries', 'Motors', 'LCD', 'CRT', 'Plastics'],
        authorizationStatus: 'Authorized (MPCB / CPCB EPR Reg #MH-2024-881)',
        contact: '+91-98220-11223',
        pickupAvailable: true,
        serviceArea: 'Pune & PCMC (15 km)',
        offeredRates: {
          PCB: 580,
          Cables: 365,
          Batteries: 165,
          Motors: 270,
          LCD: 98,
          CRT: 44,
          Plastics: 36,
        },
      },
      {
        recyclerId: 'REC-AUTH-02',
        name: 'Deccan Green Metal & PCB Recovery',
        location: 'Chakan Industrial Area, Pune',
        lat: 18.7606,
        lng: 73.8636,
        distanceKm: 7.8,
        materialsAccepted: ['PCB', 'Cables', 'Motors', 'Batteries'],
        authorizationStatus: 'Authorized (CPCB EPR Reg #MH-2025-314)',
        contact: '+91-97650-44556',
        pickupAvailable: true,
        serviceArea: 'PCMC, Chakan & Talegaon',
        offeredRates: {
          PCB: 610,
          Cables: 355,
          Batteries: 155,
          Motors: 285,
        },
      },
      {
        recyclerId: 'REC-AUTH-03',
        name: 'Narmada Circular Plastics & Glass',
        location: 'Hadapsar Industrial Estate, Pune',
        lat: 18.5089,
        lng: 73.9259,
        distanceKm: 11.4,
        materialsAccepted: ['LCD', 'CRT', 'Plastics', 'Cables'],
        authorizationStatus: 'Authorized (MPCB Reg #MH-2023-509)',
        contact: '+91-98901-77889',
        pickupAvailable: false,
        serviceArea: 'Pune East & Hadapsar',
        offeredRates: {
          LCD: 105,
          CRT: 48,
          Plastics: 40,
          Cables: 340,
        },
      },
    ],
    prices: MATERIAL_CATALOG.map((m, idx) => ({
      priceId: `PRC-${100 + idx}`,
      materialCategory: m.category,
      subCategory: m.subCategory,
      location: 'Pune / PCMC',
      dateTime: now,
      buyingPrice: m.avgRate,
      unit: m.unit,
      marketRange: `₹${m.minRate}–₹${m.maxRate}`,
      minRate: m.minRate,
      maxRate: m.maxRate,
      trend: m.trend,
      hazardLevel: m.hazardLevel,
      recyclerOfferedMax: Math.max(
        ...['REC-AUTH-01', 'REC-AUTH-02', 'REC-AUTH-03'].map(() => m.avgRate + 25)
      ),
    })),
    materials: [
      {
        lotId: 'LOT-2026-0001',
        collectorId: 'COL-MH-101',
        category: 'PCB',
        subCategory: 'Printed Circuit Boards (Motherboard/Mobile)',
        description: 'Sorted desktop motherboards and mobile PCBs',
        imageRef: 'sample-pcb.jpg',
        weightKg: 4.5,
        condition: 'Intact / Unburned',
        sourceType: 'Household & Repair Shops',
        estimatedValue: 2610,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        lotId: 'LOT-2026-0002',
        collectorId: 'COL-MH-101',
        category: 'Cables',
        subCategory: 'Insulated Copper & Data Cables',
        description: 'Mixed LAN, power cords, and charger cables',
        imageRef: 'sample-cables.jpg',
        weightKg: 3.0,
        condition: 'Insulated (Not Burned)',
        sourceType: 'Office & Household',
        estimatedValue: 950,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    transactions: [
      {
        transactionId: 'TXN-9001',
        lotId: 'LOT-2026-0001',
        collectorId: 'COL-MH-101',
        materialCategory: 'PCB',
        weightKg: 4.5,
        quotedPrice: 2610,
        finalPrice: 2610,
        recyclerId: 'REC-AUTH-01',
        recyclerName: 'Sahyadri E-Waste Recyclers Pvt. Ltd.',
        collectionLocation: 'Pimpri Market, Pune',
        handoverLocation: 'Bhosari MIDC, Pune',
        dateTime: new Date(Date.now() - 86400000 * 2).toISOString(),
        paymentMode: 'Cash',
        paymentStatus: 'Paid',
        transactionStatus: 'Confirmed',
        anomalyFlag: null,
      },
      {
        transactionId: 'TXN-9002',
        lotId: 'LOT-2026-0002',
        collectorId: 'COL-MH-101',
        materialCategory: 'Cables',
        weightKg: 3.0,
        quotedPrice: 950,
        finalPrice: 950,
        recyclerId: 'REC-AUTH-02',
        recyclerName: 'Deccan Green Metal & PCB Recovery',
        collectionLocation: 'Chinchwad Station',
        handoverLocation: 'Chinchwad Pickup Point',
        dateTime: new Date(Date.now() - 86400000).toISOString(),
        paymentMode: 'Cash',
        paymentStatus: 'Pending',
        transactionStatus: 'Handover Pending Confirmation',
        anomalyFlag: null,
      },
    ],
    traceability: [
      {
        traceId: 'TRC-5001',
        lotId: 'LOT-2026-0001',
        handoverRef: 'KC-HO-2026-8841',
        photoRef: 'sample-pcb.jpg',
        weightKg: 4.5,
        timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
        gpsLocation: '18.6298, 73.8475',
        recyclerConfirmed: true,
        status: 'Verified at Authorized Facility',
      },
      {
        traceId: 'TRC-5002',
        lotId: 'LOT-2026-0002',
        handoverRef: 'KC-HO-2026-8842',
        photoRef: 'sample-cables.jpg',
        weightKg: 3.0,
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        gpsLocation: '18.6492, 73.7910',
        recyclerConfirmed: false,
        status: 'Awaiting Recycler Confirmation',
      },
    ],
  };
}

function syncDatasetsFolder(db) {
  if (!fs.existsSync(DATASETS_DIR)) {
    fs.mkdirSync(DATASETS_DIR, { recursive: true });
  }
  for (const name of DATASET_NAMES) {
    const rows = db[name] || [];
    fs.writeFileSync(path.join(DATASETS_DIR, `${name}.json`), JSON.stringify(rows, null, 2), 'utf8');
    fs.writeFileSync(path.join(DATASETS_DIR, `${name}.csv`), toCsv(rows), 'utf8');
  }
}

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    syncDatasetsFolder(initial);
    return initial;
  }
  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  if (!fs.existsSync(DATASETS_DIR)) {
    syncDatasetsFolder(db);
  }
  return db;
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  syncDatasetsFolder(db);
}

function detectPriceAnomaly(db, category, weightKg, quotedPrice) {
  const priceRow = db.prices.find((p) => p.materialCategory === category);
  if (!priceRow || !weightKg || weightKg <= 0 || !quotedPrice) return null;
  const perKg = quotedPrice / weightKg;
  if (perKg < priceRow.minRate * 0.75) {
    return `Low-price alert: ₹${perKg.toFixed(0)}/kg is >25% below fair range (₹${priceRow.minRate}–₹${priceRow.maxRate}/kg)`;
  }
  if (perKg > priceRow.maxRate * 1.4) {
    return `High-price anomaly: ₹${perKg.toFixed(0)}/kg is >40% above typical market range`;
  }
  return null;
}

function rankRecyclers(db, category, weightKg) {
  return db.recyclers
    .filter((r) => r.materialsAccepted.includes(category))
    .map((r) => {
      const ratePerKg = r.offeredRates[category] || 0;
      const estimatedTotal = Math.round(ratePerKg * (weightKg || 1));
      const pickupBonus = r.pickupAvailable ? 20 : 0;
      const distancePenalty = r.distanceKm * 2;
      const matchScore = Math.round(ratePerKg * 0.2 + pickupBonus - distancePenalty);
      return {
        ...r,
        ratePerKg,
        estimatedTotal,
        matchScore,
      };
    })
    .sort((a, b) => b.estimatedTotal + (b.pickupAvailable ? 40 : 0) - (a.estimatedTotal + (a.pickupAvailable ? 40 : 0)));
}

function createLotAndHandover(db, payload) {
  const lotId = payload.lotId || `LOT-2026-${String(db.materials.length + 1).padStart(4, '0')}`;
  const now = payload.createdAt || new Date().toISOString();
  const priceRow = db.prices.find((p) => p.materialCategory === payload.category) || db.prices[0];
  const weightKg = Number(payload.weightKg) || 1;
  const rate = payload.offeredRatePerKg || priceRow.buyingPrice;
  const estimatedValue = Math.round(weightKg * rate);
  const finalPrice = Number(payload.quotedPrice) || estimatedValue;

  const existingLot = db.materials.find((m) => m.lotId === lotId);
  if (existingLot) {
    return { duplicate: true, lotId };
  }

  const materialRecord = {
    lotId,
    collectorId: payload.collectorId || 'COL-MH-101',
    category: payload.category,
    subCategory: priceRow.subCategory,
    description: payload.description || `${payload.category} e-waste lot`,
    imageRef: payload.imageRef || 'camera-capture.jpg',
    weightKg,
    condition: payload.condition || 'Sorted / Unburned',
    sourceType: payload.sourceType || 'Doorstep Collection',
    estimatedValue,
    createdAt: now,
  };
  db.materials.unshift(materialRecord);

  const recycler = db.recyclers.find((r) => r.recyclerId === payload.recyclerId) || db.recyclers[0];
  const handoverRef = payload.handoverRef || `KC-HO-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const anomalyFlag = detectPriceAnomaly(db, payload.category, weightKg, finalPrice);
  const paymentMode = payload.paymentMode || 'Cash';
  const paymentStatus = payload.paymentStatus || 'Pending';

  const txnRecord = {
    transactionId: `TXN-${9000 + db.transactions.length + 1}`,
    lotId,
    collectorId: materialRecord.collectorId,
    materialCategory: payload.category,
    weightKg,
    quotedPrice: finalPrice,
    finalPrice,
    recyclerId: recycler.recyclerId,
    recyclerName: recycler.name,
    collectionLocation: payload.collectionLocation || 'Pune Local',
    handoverLocation: payload.handoverLocation || recycler.location,
    dateTime: now,
    paymentMode,
    paymentStatus,
    transactionStatus: 'Handover Pending Confirmation',
    anomalyFlag,
  };
  db.transactions.unshift(txnRecord);

  const traceRecord = {
    traceId: `TRC-${5000 + db.traceability.length + 1}`,
    lotId,
    handoverRef,
    photoRef: materialRecord.imageRef,
    weightKg,
    timestamp: now,
    gpsLocation: payload.gpsLocation || '18.5204, 73.8567',
    recyclerConfirmed: false,
    status: 'Awaiting Recycler Confirmation',
  };
  db.traceability.unshift(traceRecord);

  const collector = db.collectors.find((c) => c.collectorId === materialRecord.collectorId);
  if (collector) {
    collector.totalLots += 1;
    collector.pendingDues += finalPrice;
  }

  return {
    duplicate: false,
    material: materialRecord,
    transaction: txnRecord,
    traceability: traceRecord,
  };
}

function toCsv(rows) {
  if (!rows || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (val) => {
    const str = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}

module.exports = {
  readDb,
  writeDb,
  rankRecyclers,
  createLotAndHandover,
  detectPriceAnomaly,
  toCsv,
};
