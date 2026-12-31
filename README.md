# Kolo

A culture-first Nigerian savings experience prototype. Kolo is a savings tool concept, not a bank or a general-purpose spending wallet.

## Phase 1 prototype

- React + Vite frontend
- CSS 3D Kolo illustration and deposit/break animations
- First-launch language choice: English, Nigerian Pidgin, Yorùbá, Hausa and Igbo
- Solo Kolo creation and savings targets
- Simulated incoming transfer to a specific Kolo
- Local demo persistence using `localStorage`
- Voice input using the browser Web Speech API where supported
- Responsive desktop and mobile layout

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

To check the production build:

```bash
npm run build
npm run preview
```

## Important demo boundary

The account number and bank name shown in the Drop Money sheet are fictional demo details. The simulate button only updates local browser data. No real deposits, transfers, payouts, or financial accounts are connected.

## Architecture

UI components call the context layer. The context calls `src/services/koloService.js`. That service currently uses localStorage and is the intended replacement point for authenticated API calls in Phase 2.

- `fetchKolos()`
- `createKolo()`
- `recordDeposit()`
- `breakKolo()`

## Roadmap

1. Improve the 3D Kolo model and sound design.
2. Complete voice intent parsing and localized audio confirmations.
3. Build Ajo / Esusu / Adashe and Spray gifting flows.
4. Add tests, backend API contracts, authentication and secure server-side transaction verification.
5. Integrate a licensed Nigerian payment partner only after legal, compliance and security design.

Never use the demo account details for real transfers.
