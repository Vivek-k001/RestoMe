# RestoMe — Multi-Device Restaurant & Hotel Operations Platform

RestoMe is built as **5 separate, independently runnable applications** synchronized in real time over **Socket.io + REST API** backed by **MongoDB (Mongoose)** (with automatic local disk persistence fallback if `mongod` is offline):

---

## Architecture Overview

| Folder | Role / Device | Stack | Port |
| :--- | :--- | :--- | :---: |
| `server/` | Central Backend & Database | Node.js + Express + Socket.io + MongoDB | `4000` |
| `apps/biller-desktop/` | **Biller & Front Desk** | **Electron Desktop App** + React + Tailwind | `5171` |
| `apps/kitchen-tv/` | **Kitchen Display System (TV)** | React Dark KDS + Web Audio Chime | `5172` |
| `apps/waiter-tab/` | **Waiter Handheld Tablet** | React + Capacitor (`.apk` ready) + PWA | `5173` |
| `apps/manager-mobile/` | **Manager Phone Cockpit** | React + Capacitor (`.apk` ready) + PWA | `5174` |
| `shared/` | Shared Types, Client Store, Print & Audio | TypeScript + Zustand + Socket.io-client | — |

---

## Quick Start (Run Everything Together)

From `C:\Users\User\Documents\RestoMe`:

```bash
npm run dev
```

This starts the central backend server plus all 4 separate device applications on their own ports:
- **Central Server API:** `http://localhost:4000/api/health`
- **Biller Desktop (Web/Dev):** `http://localhost:5171` (or run Electron native window via `npm run electron:biller`)
- **Kitchen TV (Smart TV / Wall Monitor):** `http://localhost:5172`
- **Waiter Tab (Tablet):** `http://localhost:5173`
- **Manager Mobile (Phone):** `http://localhost:5174`

---

## Launch Native Electron Desktop Window (Biller)

```bash
npm run electron:biller
```

---

## Build Android APKs for Waiter Tab & Manager Mobile

Inside either `apps/waiter-tab` or `apps/manager-mobile`:

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

---

## Key Features Implemented Across Devices

1. **Biller Desktop (`apps/biller-desktop`)**:
   - Interactive zone-filtered floor map (`Available`, `Occupied`, `Billed`, `Needs Bus`, `Reserved`).
   - **Table Merge & Split**: Merge multiple tables (e.g., 4+6 = 10 seats) and auto-split on clean.
   - **Phone Call Seat Booking**: Party-size matcher, automatic merge recommendation for large groups (10+ pax), CRM caller recognition, booking comments.
   - **POS Billing**: Full bill, Equal Split, Itemized Split, Hotel Room Charge with HTML5 Digital Signature Pad, 80mm/58mm Thermal Receipt Preview & Print.
   - **Morning Shift Check-In**: Opening cash till checklist & staff clock-in/clock-out roster.
   - **Venue Customizer**: Rename restaurant/hotel, currency, tax/service charge, add tables (syncs live across all 4 apps).

2. **Kitchen TV (`apps/kitchen-tv`)**:
   - Matte high-contrast dark display with live KOT cards & urgency timers (`#34C759` <10m, `#FFCC00` 10-14m, `#FF5A52` 15m+).
   - Web Audio API chime when new orders arrive from Waiter Tablets.
   - Red CRM Auto-Allergy Banner on tickets.
   - Station filters & live Chef workload queues.
   - **86'd Out-of-Stock Switch** (immediately disables items on Waiter Tablets).
   - **Shift Leftovers & Raw Stock Monitor**.

3. **Waiter Tab (`apps/waiter-tab`)**:
   - Waiter identity selector + live allocated table radar + type-to-find table search.
   - Touch menu order pad with 86'd locks, modifier chips, custom chef notes.
   - **Smart Chef Allocation Router**: Auto-recommends ready/idle or finishing-soon chef per station.
   - **Transfer Table** & **Request Bill** actions.

4. **Manager Mobile (`apps/manager-mobile`)**:
   - Mobile-first bottom-tab cockpit.
   - **Profit & Sales**: Settled revenue, net profit margin, open floor value, payment breakdown.
   - **Kitchen Stocks**: Live BOM-depleted raw stock levels, manual restocking, leftover waste summary.
   - **Next-Day Delivery Needed**: Auto-generated supplier procurement order with WhatsApp Copy & `.txt` Export.
   - **Guest CRM**: Full guest directory (VIP Gold, Regular, New), allergies, preferences, birthdays, auto-incremented lifetime spend & visits.
   - **Management Hub**: Rename venue/shop, edit currency, manage menu items & tables, inspect staff shift hours.
