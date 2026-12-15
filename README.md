# Kabadiwala Connect (SIH26229 Prototype)

**Theme:** Clean & Green Technology (Software Edition)  
**Sponsor:** Ministry of Mines (MoM) / JNARDDC

An offline-first, vernacular (Marathi, Hindi, English), low-literacy mobile PWA + Recycler Portal + Live Structured Datasets backend designed to bring informal scrap collectors into the formal e-waste recycling chain.

## Features Implemented
- **Collector Mobile PWA (`/`):**
  - **Multilingual & Voice-Assisted:** Marathi, Hindi, and English UI with spoken price board & safety audio (Web Speech API).
  - **Offline-First Architecture:** Service Worker caching + `localStorage` offline queue with automatic sync (`/api/sync`) and a manual Online/Offline toggle for live demos.
  - **AI Material Detection & Valuation:** Photo upload with on-device heuristic classification, weight input, instant fair-value estimate, and price anomaly detection.
  - **Authorized Recycler Matching:** Ranks CPCB/MPCB-authorized recyclers by offered rate, pickup availability, and distance.
  - **Verifiable Handover & Cash-Friendly Ledger:** Generates timestamped, GPS-tagged handover receipts; supports cash or optional UPI.
  - **Safety Guidance:** Pictorial + audio warnings against cable burning, acid leaching, and CRT/battery hazards.
- **Recycler Portal (`/recycler.html`):** Update daily buying rates & pickup availability, inspect incoming lots, and confirm handovers.
- **Live Datasets (`/datasets.html`):** View and export CSV/JSON for all 6 required datasets (`materials`, `prices`, `recyclers`, `transactions`, `traceability`, `collectors`).

## Run Locally
```powershell
node server.js
```
Then open `http://localhost:3000` in your browser.
