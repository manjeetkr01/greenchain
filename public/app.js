(function () {
  const { TRANSLATIONS, speakText, getMaterialLabel } = window.KC_I18N;

  const CAT_META = [
    { id: 'PCB', icon: '🖥️', label: 'PCB' },
    { id: 'Cables', icon: '🔌', label: 'Cables' },
    { id: 'Batteries', icon: '🔋', label: 'Batteries' },
    { id: 'Motors', icon: '⚙️', label: 'Motors' },
    { id: 'LCD', icon: '📺', label: 'LCD' },
    { id: 'CRT', icon: '📻', label: 'CRT' },
    { id: 'Plastics', icon: '🧴', label: 'Plastics' },
  ];

  const STORAGE_KEYS = {
    CACHE: 'kc_cached_data_v1',
    QUEUE: 'kc_offline_queue_v1',
    LANG: 'kc_lang_v1',
    VOLUME: 'kc_volume_v1',
  };

  let state = {
    lang: localStorage.getItem(STORAGE_KEYS.LANG) || 'en',
    volumeEnabled: localStorage.getItem(STORAGE_KEYS.VOLUME) !== 'false',
    isOffline: !navigator.onLine,
    selectedCategory: 'PCB',
    uploadedImageName: 'camera-capture.jpg',
    prices: [],
    recyclers: [],
    transactions: [],
    traceability: [],
    collector: { collectorId: 'COL-MH-101', totalEarnings: 0, pendingDues: 0, totalLots: 0 },
  };

  function getQueue() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.QUEUE) || '[]');
    } catch {
      return [];
    }
  }

  function setQueue(q) {
    localStorage.setItem(STORAGE_KEYS.QUEUE, JSON.stringify(q));
    updateSyncBadge();
  }

  function updateSyncBadge() {
    const q = getQueue();
    const syncBtn = document.getElementById('syncBtn');
    const syncCount = document.getElementById('syncCount');
    if (q.length > 0) {
      syncBtn.style.display = 'inline-flex';
      syncCount.textContent = String(q.length);
    } else {
      syncBtn.style.display = 'none';
    }
  }

  function updateNetworkUI() {
    const t = TRANSLATIONS[state.lang];
    const toggle = document.getElementById('networkToggle');
    const dot = document.getElementById('netDot');
    const lbl = document.getElementById('netLabel');
    if (state.isOffline) {
      toggle.classList.add('offline');
      dot.textContent = '🔴';
      lbl.textContent = t.offline;
    } else {
      toggle.classList.remove('offline');
      dot.textContent = '🟢';
      lbl.textContent = t.online;
    }
  }

  function applyTranslations() {
    const t = TRANSLATIONS[state.lang];
    document.getElementById('brandName').textContent = t.appName;
    document.getElementById('syncLabel').textContent = t.pendingSync;
    document.getElementById('navPrices').textContent = t.tabPrices;
    document.getElementById('navSell').textContent = t.tabSell;
    document.getElementById('navRecyclers').textContent = t.tabRecyclers;
    document.getElementById('navLedger').textContent = t.tabLedger;
    document.getElementById('navSafety').textContent = t.tabSafety;

    document.getElementById('priceBoardTitle').textContent = t.priceBoardTitle;
    document.getElementById('listenAllTxt').textContent = t.listenAll;
    document.getElementById('createLotTitle').textContent = t.createLotTitle;
    document.getElementById('lblPhoto').textContent = t.uploadPhoto;
    document.getElementById('aiDetectHint').textContent = t.aiDetectHint;
    document.getElementById('lblCategory').textContent = t.selectCategory;
    document.getElementById('lblWeight').textContent = t.weightKg;
    document.getElementById('lblEstimate').textContent = t.estimatedValue;
    document.getElementById('lblRecycler').textContent = t.chooseRecycler;
    document.getElementById('lblPayment').textContent = t.paymentMode;
    document.getElementById('optCash').textContent = t.cashOpt;
    document.getElementById('optUpi').textContent = t.upiOpt;
    document.getElementById('submitLotTxt').textContent = t.submitHandover;
    document.getElementById('recyclersTitle').textContent = t.recyclersTitle;
    document.getElementById('ledgerTitle').textContent = t.ledgerTitle;
    document.getElementById('lblEarned').textContent = t.totalEarned;
    document.getElementById('lblPending').textContent = t.pendingDues;
    document.getElementById('lblLots').textContent = t.totalLots;
    document.getElementById('safetyTitle').textContent = t.safetyTitle;
    document.getElementById('safetyLead').textContent = t.safetyLead;

    updateNetworkUI();
    renderSafety();
    renderPrices();
    renderCategories();
    renderLedger();
  }

  async function loadData() {
    if (!state.isOffline) {
      try {
        const [pricesRes, recRes, colRes] = await Promise.all([
          fetch('/api/prices').then((r) => r.json()),
          fetch('/api/recyclers').then((r) => r.json()),
          fetch('/api/collector/COL-MH-101').then((r) => r.json()),
        ]);
        if (pricesRes.prices) state.prices = pricesRes.prices;
        if (recRes.recyclers) state.recyclers = recRes.recyclers;
        if (colRes.collector) {
          state.collector = colRes.collector;
          state.transactions = colRes.transactions || [];
          state.traceability = colRes.traceability || [];
        }
        localStorage.setItem(
          STORAGE_KEYS.CACHE,
          JSON.stringify({
            prices: state.prices,
            recyclers: state.recyclers,
            collector: state.collector,
            transactions: state.transactions,
            traceability: state.traceability,
          })
        );
      } catch {
        loadFromCache();
      }
    } else {
      loadFromCache();
    }
    renderAll();
  }

  function loadFromCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.CACHE) || '{}');
      if (cached.prices) state.prices = cached.prices;
      if (cached.recyclers) state.recyclers = cached.recyclers;
      if (cached.collector) state.collector = cached.collector;
      if (cached.transactions) state.transactions = cached.transactions;
      if (cached.traceability) state.traceability = cached.traceability;
    } catch {
      // ignore
    }
  }

  function renderPrices() {
    const container = document.getElementById('priceList');
    const t = TRANSLATIONS[state.lang];
    container.innerHTML = '';
    for (const p of state.prices) {
      const mat = getMaterialLabel(p.materialCategory, state.lang);
      const unitLabel = t.unitKg || p.unit;
      const trendBadge =
        p.trend === 'up'
          ? `<span class="badge badge-green">▲ ${t.trendUp || 'Up'}</span>`
          : p.trend === 'down'
          ? `<span class="badge badge-amber">▼ ${t.trendDown || 'Down'}</span>`
          : `<span class="badge badge-blue">● ${t.trendStable || 'Stable'}</span>`;

      const div = document.createElement('div');
      div.className = 'price-card';
      div.innerHTML = `
        <div>
          <div style="font-weight:700;">${mat.name} — ${mat.sub}</div>
          <div style="font-size:0.78rem; color:var(--muted); margin-top:2px;">${t.rangeLabel || 'Range'}: ${p.marketRange}/${unitLabel} • ${trendBadge}</div>
        </div>
        <div style="text-align:right;">
          <div class="price-rate">₹${p.buyingPrice}/${unitLabel}</div>
        </div>
      `;
      container.appendChild(div);
    }
  }

  function renderCategories() {
    const grid = document.getElementById('categoryGrid');
    grid.innerHTML = '';
    for (const cat of CAT_META) {
      const mat = getMaterialLabel(cat.id, state.lang);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-btn ${state.selectedCategory === cat.id ? 'selected' : ''}`;
      btn.innerHTML = `<span class="cat-icon">${cat.icon}</span>${mat.name}`;
      btn.addEventListener('click', () => {
        state.selectedCategory = cat.id;
        renderCategories();
        updateValuationAndRecyclers();
      });
      grid.appendChild(btn);
    }
  }

  function getRankedRecyclersLocal(category, weightKg) {
    return state.recyclers
      .filter((r) => r.materialsAccepted.includes(category))
      .map((r) => {
        const ratePerKg = (r.offeredRates && r.offeredRates[category]) || 0;
        const estimatedTotal = Math.round(ratePerKg * weightKg);
        return { ...r, ratePerKg, estimatedTotal };
      })
      .sort((a, b) => b.estimatedTotal + (b.pickupAvailable ? 40 : 0) - (a.estimatedTotal + (a.pickupAvailable ? 40 : 0)));
  }

  function updateValuationAndRecyclers() {
    const weight = Math.max(0.5, Number(document.getElementById('weightInput').value) || 1);
    const priceRow = state.prices.find((p) => p.materialCategory === state.selectedCategory);
    const matches = getRankedRecyclersLocal(state.selectedCategory, weight);

    const select = document.getElementById('recyclerSelect');
    select.innerHTML = '';
    for (const r of matches) {
      const opt = document.createElement('option');
      opt.value = r.recyclerId;
      opt.textContent = `${r.name} — ₹${r.ratePerKg}/kg (${r.distanceKm} km${r.pickupAvailable ? ', Pickup' : ''})`;
      select.appendChild(opt);
    }

    const chosen = matches[0];
    const rate = chosen ? chosen.ratePerKg : priceRow ? priceRow.buyingPrice : 100;
    const estimate = Math.round(weight * rate);
    document.getElementById('estimateAmount').textContent = `₹${estimate}`;

    const info = document.getElementById('recyclerMatchInfo');
    if (chosen) {
      info.innerHTML = `✅ ${chosen.authorizationStatus} • ${chosen.pickupAvailable ? '🚚 Doorstep Pickup Available' : '🏢 Drop-off at Facility'}`;
    } else {
      info.textContent = '';
    }
  }

  function renderRecyclerDirectory() {
    const wrap = document.getElementById('recyclerCards');
    wrap.innerHTML = '';
    for (const r of state.recyclers) {
      const ratesHtml = Object.entries(r.offeredRates || {})
        .map(([k, v]) => `<span class="badge badge-green" style="margin:2px;">${k}: ₹${v}/kg</span>`)
        .join(' ');
      const card = document.createElement('div');
      card.className = 'card';
      card.style.marginBottom = '10px';
      card.innerHTML = `
        <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <div>
            <div style="font-weight:700; font-size:1rem;">${r.name}</div>
            <div style="font-size:0.82rem; color:var(--muted);">${r.location} • ${r.distanceKm} km • ${r.contact}</div>
            <div style="font-size:0.78rem; color:var(--primary); font-weight:600; margin-top:3px;">${r.authorizationStatus}</div>
          </div>
          <div>
            <span class="badge ${r.pickupAvailable ? 'badge-blue' : 'badge-amber'}">
              ${r.pickupAvailable ? '🚚 Pickup Available' : '🏢 Drop-off Only'}
            </span>
          </div>
        </div>
        <div style="margin-top:8px;">${ratesHtml}</div>
      `;
      wrap.appendChild(card);
    }
  }

  function renderLedger() {
    const queue = getQueue();
    const pendingQueuedAmt = queue.reduce((sum, item) => sum + (item.quotedPrice || 0), 0);

    document.getElementById('statEarned').textContent = `₹${state.collector.totalEarnings || 0}`;
    document.getElementById('statPending').textContent = `₹${(state.collector.pendingDues || 0) + pendingQueuedAmt}`;
    document.getElementById('statLots').textContent = String((state.collector.totalLots || 0) + queue.length);

    const list = document.getElementById('ledgerList');
    list.innerHTML = '';

    const combined = [
      ...queue.map((q) => ({
        lotId: q.lotId,
        materialCategory: q.category,
        weightKg: q.weightKg,
        finalPrice: q.quotedPrice,
        recyclerName: q.recyclerName || q.recyclerId,
        paymentMode: q.paymentMode,
        paymentStatus: 'Queued Offline',
        transactionStatus: 'Waiting for Internet Sync',
        handoverRef: q.handoverRef,
      })),
      ...state.transactions,
    ];

    for (const tx of combined) {
      const badgeClass =
        tx.paymentStatus === 'Paid'
          ? 'badge-green'
          : tx.paymentStatus === 'Queued Offline'
          ? 'badge-blue'
          : 'badge-amber';
      const matName = getMaterialLabel(tx.materialCategory, state.lang).name;
      const item = document.createElement('div');
      item.className = 'price-card';
      item.style.marginBottom = '8px';
      item.innerHTML = `
        <div>
          <div style="font-weight:700;">${tx.lotId} • ${matName} (${tx.weightKg} ${TRANSLATIONS[state.lang].unitKg || 'kg'})</div>
          <div style="font-size:0.8rem; color:var(--muted);">${tx.recyclerName} • ${tx.paymentMode}</div>
          <div style="font-size:0.76rem; color:var(--muted);">${tx.transactionStatus}</div>
        </div>
        <div style="text-align:right;">
          <div class="price-rate">₹${tx.finalPrice}</div>
          <span class="badge ${badgeClass}">${tx.paymentStatus}</span>
        </div>
      `;
      list.appendChild(item);
    }
  }

  function renderSafety() {
    const t = TRANSLATIONS[state.lang];
    const wrap = document.getElementById('safetyCards');
    wrap.innerHTML = '';
    for (const item of t.safetyCards) {
      const div = document.createElement('div');
      div.className = 'card safety-card';
      div.innerHTML = `
        <div style="font-weight:700; color:var(--danger); margin-bottom:4px;">⚠️ ${item.title}</div>
        <div style="font-size:0.88rem;">${item.body}</div>
      `;
      wrap.appendChild(div);
    }
  }

  function renderAll() {
    renderPrices();
    renderCategories();
    updateValuationAndRecyclers();
    renderRecyclerDirectory();
    renderLedger();
    renderSafety();
    updateSyncBadge();
  }

  // Lightweight on-device AI material classifier (filename + canvas color heuristics)
  function classifyMaterialImage(file) {
    return new Promise((resolve) => {
      const name = (file.name || '').toLowerCase();
      if (name.includes('pcb') || name.includes('board')) return resolve({ category: 'PCB', confidence: 93 });
      if (name.includes('cable') || name.includes('wire')) return resolve({ category: 'Cables', confidence: 91 });
      if (name.includes('batt')) return resolve({ category: 'Batteries', confidence: 90 });
      if (name.includes('motor')) return resolve({ category: 'Motors', confidence: 88 });
      if (name.includes('crt')) return resolve({ category: 'CRT', confidence: 87 });
      if (name.includes('lcd') || name.includes('screen')) return resolve({ category: 'LCD', confidence: 86 });

      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 32, 32);
        const data = ctx.getImageData(0, 0, 32, 32).data;
        let r = 0, g = 0, b = 0;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        const px = data.length / 4;
        r /= px; g /= px; b /= px;
        URL.revokeObjectURL(url);

        if (g > r + 12 && g > b + 12) return resolve({ category: 'PCB', confidence: 84 });
        if (r > g + 25 && r > b + 20) return resolve({ category: 'Cables', confidence: 81 });
        if (r < 75 && g < 75 && b < 75) return resolve({ category: 'Batteries', confidence: 78 });
        return resolve({ category: 'Motors', confidence: 75 });
      };
      img.onerror = () => resolve({ category: 'PCB', confidence: 74 });
      img.src = url;
    });
  }

  async function submitLot() {
    const weightKg = Math.max(0.5, Number(document.getElementById('weightInput').value) || 1);
    const recyclerId = document.getElementById('recyclerSelect').value;
    const recycler = state.recyclers.find((r) => r.recyclerId === recyclerId) || state.recyclers[0];
    const rate = (recycler && recycler.offeredRates && recycler.offeredRates[state.selectedCategory]) || 100;
    const quotedPrice = Math.round(weightKg * rate);
    const paymentMode = document.getElementById('paymentSelect').value;
    const lotId = `LOT-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const handoverRef = `KC-HO-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

    let gpsLocation = '18.5204, 73.8567 (Pune)';
    if (navigator.geolocation) {
      try {
        const pos = await new Promise((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 1500 })
        );
        gpsLocation = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
      } catch {
        // fallback GPS
      }
    }

    const payload = {
      lotId,
      handoverRef,
      collectorId: state.collector.collectorId,
      category: state.selectedCategory,
      weightKg,
      offeredRatePerKg: rate,
      quotedPrice,
      recyclerId: recycler.recyclerId,
      recyclerName: recycler.name,
      paymentMode,
      imageRef: state.uploadedImageName,
      gpsLocation,
      createdAt: new Date().toISOString(),
    };

    let syncedImmediately = false;
    if (!state.isOffline) {
      try {
        const res = await fetch('/api/lots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          syncedImmediately = true;
          await loadData();
        }
      } catch {
        syncedImmediately = false;
      }
    }

    if (!syncedImmediately) {
      const q = getQueue();
      q.unshift(payload);
      setQueue(q);
      renderLedger();
    }

    const receipt = document.getElementById('handoverReceipt');
    receipt.style.display = 'block';
    receipt.innerHTML = `
      <div style="font-weight:800; color:var(--primary); font-size:1.05rem;">📄 Verifiable Handover Record</div>
      <div style="margin-top:8px; font-size:0.88rem;">
        <div><strong>Handover Ref:</strong> ${handoverRef}</div>
        <div><strong>Lot ID:</strong> ${lotId}</div>
        <div><strong>Material:</strong> ${state.selectedCategory} (${weightKg} kg)</div>
        <div><strong>Estimated Value:</strong> ₹${quotedPrice} (${paymentMode})</div>
        <div><strong>Recycler:</strong> ${recycler.name}</div>
        <div><strong>GPS & Time:</strong> ${gpsLocation} • ${new Date().toLocaleTimeString()}</div>
        <div style="margin-top:6px;">
          <span class="badge ${syncedImmediately ? 'badge-green' : 'badge-amber'}">
            ${syncedImmediately ? '✅ Synced to Formal Chain' : '⏳ Saved Offline (Will Auto-Sync)'}
          </span>
        </div>
      </div>
    `;
  }

  async function syncOfflineQueue() {
    const q = getQueue();
    if (q.length === 0 || state.isOffline) return;
    try {
      const res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: q }),
      });
      if (res.ok) {
        setQueue([]);
        await loadData();
      }
    } catch {
      // keep in queue
    }
  }

  // Event bindings
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  document.getElementById('langSelect').addEventListener('change', (e) => {
    state.lang = e.target.value;
    localStorage.setItem(STORAGE_KEYS.LANG, state.lang);
    applyTranslations();
  });

  document.getElementById('networkToggle').addEventListener('click', () => {
    state.isOffline = !state.isOffline;
    updateNetworkUI();
    if (!state.isOffline) {
      syncOfflineQueue();
    }
  });

  document.getElementById('syncBtn').addEventListener('click', syncOfflineQueue);

  document.getElementById('weightInput').addEventListener('input', updateValuationAndRecyclers);
  document.getElementById('recyclerSelect').addEventListener('change', () => {
    const weight = Math.max(0.5, Number(document.getElementById('weightInput').value) || 1);
    const r = state.recyclers.find((x) => x.recyclerId === document.getElementById('recyclerSelect').value);
    if (r) {
      const rate = r.offeredRates[state.selectedCategory] || 100;
      document.getElementById('estimateAmount').textContent = `₹${Math.round(weight * rate)}`;
    }
  });

  document.getElementById('photoInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    state.uploadedImageName = file.name;
    const preview = document.getElementById('photoPreview');
    preview.src = URL.createObjectURL(file);
    preview.style.display = 'block';

    const prediction = await classifyMaterialImage(file);
    state.selectedCategory = prediction.category;
    const aiBox = document.getElementById('aiResult');
    aiBox.style.display = 'block';
    aiBox.textContent = `🤖 AI Material Detection: ${prediction.category} (${prediction.confidence}% confidence) — you can change below if needed.`;
    renderCategories();
    updateValuationAndRecyclers();
  });

  document.getElementById('submitLotBtn').addEventListener('click', submitLot);

  function updateVolumeUI() {
    const btn = document.getElementById('volumeToggleBtn');
    if (!btn) return;
    if (state.volumeEnabled) {
      btn.textContent = '🔊 Volume: ON';
      btn.style.background = '#e8f0ec';
      btn.style.color = 'var(--text)';
    } else {
      btn.textContent = '🔇 Volume: OFF';
      btn.style.background = '#f8d7da';
      btn.style.color = '#842029';
    }
  }

  document.getElementById('volumeToggleBtn').addEventListener('click', () => {
    state.volumeEnabled = !state.volumeEnabled;
    localStorage.setItem(STORAGE_KEYS.VOLUME, String(state.volumeEnabled));
    if (!state.volumeEnabled && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    updateVolumeUI();
  });

  document.getElementById('listenAllBtn').addEventListener('click', () => {
    if (!state.volumeEnabled) return;
    const t = TRANSLATIONS[state.lang];
    const summary = state.prices
      .map((p) => {
        const spokenName = getMaterialLabel(p.materialCategory, state.lang).name;
        return t.rateSpeech ? t.rateSpeech(spokenName, p.buyingPrice) : `${spokenName} ${p.buyingPrice} rupees`;
      })
      .join(' ');
    speakText(summary, state.lang);
  });

  document.getElementById('speakEstimateBtn').addEventListener('click', () => {
    if (!state.volumeEnabled) return;
    const amt = document.getElementById('estimateAmount').textContent;
    const spokenName = getMaterialLabel(state.selectedCategory, state.lang).name;
    const msg =
      state.lang === 'en'
        ? `${spokenName} estimate is ${amt}`
        : state.lang === 'mr'
        ? `${spokenName} ची अंदाजे किंमत ${amt} आहे`
        : `${spokenName} की अनुमानित कीमत ${amt} है`;
    speakText(msg, state.lang);
  });

  document.getElementById('listenSafetyBtn').addEventListener('click', () => {
    if (!state.volumeEnabled) return;
    const t = TRANSLATIONS[state.lang];
    speakText(t.safetyLead, state.lang);
  });

  window.addEventListener('online', () => {
    state.isOffline = false;
    updateNetworkUI();
    syncOfflineQueue();
  });

  window.addEventListener('offline', () => {
    state.isOffline = true;
    updateNetworkUI();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }

  document.getElementById('langSelect').value = state.lang;
  updateVolumeUI();
  applyTranslations();
  loadData();
})();
