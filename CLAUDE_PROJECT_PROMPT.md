# 🚀 RESTOME — MASTER DEVELOPER HANDOVER SPECIFICATION FOR CLAUDE SONNET

> **Instructions for Claude Sonnet:**  
> You are tasked with building **RestoMe**, an enterprise-grade, real-time Restaurant & Hotel Dining Operations Management System.  
> You must build the complete application with **zero placeholders, zero fake stubs, zero design mistakes, and 100% working functional state**.  
> Follow the strict rules, architectural requirements, and UI guidelines detailed below.

---

## 1. CORE TECH STACK & ARCHITECTURE

* **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Lucide React Icons.
* **State Management:** Zustand (with LocalStorage/IndexedDB state persistence for 100% offline crash resilience).
* **Backend Server:** Node.js + Express + Socket.io (WebSocket real-time broadcasting).
* **Database:** MongoDB (via Mongoose ODM) with fallback in-memory/mock state so the frontend is immediately functional.
* **Receipt Engine:** Monospace CSS `@media print` 80mm/58mm thermal receipt printing layout.
* **Audio Alerts:** Web Audio API (synthesized chime for new kitchen orders and ticket delay warnings).

---

## 2. STRICT UI/UX MANDATE (CRITICAL)

> [!CAUTION]
> **DO NOT USE:**
> * ❌ NO Neon glows, NO cyberpunk aesthetics, NO bright purplish gaming themes.
> * ❌ NO heavy multi-color gradients.
> * ❌ NO cluttered or unaligned elements.

> [!IMPORTANT]
> **DO USE (Clean, Professional, Enterprise Hospitality Grade):**
> * Flat, matte surfaces with crisp 1px borders (`border-slate-200` in light mode, `border-slate-800` in dark mode).
> * Clean typography (`Inter`, `-apple-system`, `Segoe UI`, `Roboto`), crisp tracking, and high legibility.
> * Intuitive tab navigation and seamless responsive layouts.

### Approved Color Palette & Semantic Usage:
* **Soft Coral Red (`#FF5A52`):** Urgent Timers (>15m delay), Table Needs Bus/Cleaning, 86'd Out-of-Stock, Allergy Warnings.
* **Warm Tangerine Orange (`#FF9500`):** In-Prep / Cooking in Progress, Overdue Follow-up, Awaiting Cashier Settlement.
* **Soft Sunflower Yellow (`#FFCC00`):** Approaching Timers (10m–14m), Table Billed / Check Requested, Reservation Buffer.
* **Apple Mint Green (`#34C759`):** Table Available / Free, Order Ready to Expedite, Payment Success, Normal Stock.
* **Cyan / Sky Blue (`#30B0C7`):** Order Dispatched, Beverage Station, Hotel Room Service Orders.
* **Apple Royal Blue (`#007AFF`):** Primary Action Buttons, Table Seated / Occupied, Active Selected Tab.
* **Lilac Violet (`#AF52DE`):** Reserved Tables, VIP Gold Guest Badge, Special Occasions (Birthdays / Anniversaries).

---

## 3. THE 4 DEDICATED DEVICE VIEWS

RestoMe must include a top-level **Device / Role Switcher** so any tester or user can immediately switch between the 4 dedicated hardware views:

### View 1: 💻 Biller & Hostess Desktop (Electron / Desktop View)
1. **Interactive Table Floor Plan:**
   * Customizable Zones (*Main Dining, Outdoor Patio, VIP Lounge, Hotel Rooms*).
   * Live color-coded table states: `Available` (Green), `Occupied` (Royal Blue), `Billed` (Yellow), `Awaiting Bus` (Coral Red), `Reserved` (Lilac).
   * **Table Merge & Split Feature:** 1-click select Table 3 (4 seats) + Table 4 (6 seats) &rarr; fuses into `Table 3+4 (10 Pax)` with unified billing. Unmerges upon payment and cleaning.
2. **Phone Call Reservation & Seat Booking Pad:**
   * Customer calls &rarr; enters party size (e.g. 10 Pax), time, name, phone, comments (*"Birthday, bringing outside cake"*).
   * Highlights matching capacity tables, locks table 45 mins before time, and provides 1-click "Seat Party" when guests arrive.
3. **POS Billing & Thermal Print:**
   * Live table selector showing seated guests, active orders, and running total.
   * Split billing (by seat, equal split, or itemized).
   * Monospace 80mm/58mm thermal receipt preview modal with 1-click physical print button.
   * Multi-payment: Cash, Credit Card, UPI / QR, and **Hotel Room Charge** (with digital signature pad).
4. **Morning Shift Staff Check-In:**
   * Staff clock-in across roles (Manager, Chef, Waiter, Cashier) generating that day's shift record.

---

### View 2: 📺 Kitchen Display System (KDS on Smart TV / Wall Monitor)
1. **Live KOT (Kitchen Order Tickets):**
   * Table #, Waiter Name, Time elapsed, item list with custom modifiers (*"Medium rare, no onions"*).
   * Urgency timers: Green (0–9m), Yellow (10–14m), Flashing Red (15m+).
   * Web Audio bell chime on new incoming orders.
   * Action buttons: `Start Prep` &rarr; `Ready to Expedite`.
2. **Smart Chef Load-Balancing:**
   * Displays chef workloads per station (Grill, Sauté, Fry, Bar).
3. **🛑 86'd Out-of-Stock Switch:**
   * 1-tap marks any ingredient/dish `SOLD OUT` and instantly locks it on all waiter tabs.
4. **End-of-Shift Leftovers & Waste Tracker:**
   * Log unsold cooked dishes and spoiled raw stock with reasons.

---

### View 3: 📱 Waiter Tab (Tablet / Handheld Touch View)
1. **Allocated Table Radar:**
   * Visual table matrix showing table status, assigned tables, and dining timers.
2. **Rapid Touch Order Pad:**
   * Category tabs (*Starters, Mains, Grill, Drinks, Desserts*).
   * 1-tap item addition with quantity modifiers and custom notes.
   * **Smart Chef Router:** Highlights the chef who is currently idle or about to finish cooking.
3. **1-Tap Service Actions:**
   * **Transfer Table:** Move running order if guests change tables.
   * **Request Bill:** Pings cashier that table wants to pay.

---

### View 4: 📲 Manager Mobile (Mobile Phone View)
1. **Executive Revenue & Profit Cockpit:**
   * Live Daily Revenue, Average Ticket Size, and Gross Margin.
2. **Live Kitchen Stock & Low-Stock Alerts:**
   * Ingredient inventory tracker with red badges when stock drops below safety reorder point.
3. **Automated Next-Day Procurement Requisition:**
   * Auto-compiles low-stock ingredients + shift leftovers into tomorrow's supplier delivery order with 1-click export.
4. **Guest CRM Directory:**
   * VIP Gold, Regular, and New guest profiles, total visits, lifetime spend, dining history, and favorite tables.
   * **Auto-Allergy Injection:** Guest allergies stored in CRM automatically inject into kitchen tickets in red!
5. **Staff Shift Log:**
   * On-duty staff list and shift hours worked.

---

## 4. PROJECT STRUCTURE TO SCAFFOLD

```
RestoMe/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── types/index.ts              # Full TypeScript interfaces
│   │   ├── store/useRestoStore.ts      # Complete Zustand store with seed data
│   │   ├── components/
│   │   │   ├── Navbar.tsx              # Top bar with role/device switcher
│   │   │   ├── biller/
│   │   │   │   ├── BillerDesktop.tsx   # Floor plan, POS, thermal bill
│   │   │   │   ├── FloorMap.tsx        # Tables, merge & reservations
│   │   │   │   ├── ReservationModal.tsx# 10-person phone booking
│   │   │   │   ├── ThermalReceipt.tsx  # 80mm monospace printable bill
│   │   │   │   └── StaffCheckIn.tsx    # Morning shift clock-in
│   │   │   ├── kitchen/
│   │   │   │   ├── KitchenTV.tsx       # KDS screen with audio chimes
│   │   │   │   ├── TicketCard.tsx      # KOT with timers
│   │   │   │   ├── Stock86Toggle.tsx   # Out-of-Stock switch
│   │   │   │   └── LeftoverLog.tsx     # Waste tracker
│   │   │   ├── waiter/
│   │   │   │   ├── WaiterTab.tsx       # Touch order pad & table radar
│   │   │   │   └── SmartChefRouter.tsx # Load balancing indicator
│   │   │   ├── manager/
│   │   │   │   ├── ManagerMobile.tsx   # Revenue, stock alerts, CRM
│   │   │   │   ├── ProcurementList.tsx # Next-day supplier order
│   │   │   │   └── GuestCRM.tsx        # VIP guest profiles & history
│   │   │   └── common/                 # Badges, modals, clean UI elements
│   │   └── utils/
│   │       ├── sound.ts                # Web Audio chime generator
│   │       └── thermalPrinter.ts       # 80mm formatter & print triggers
└── server/
    ├── package.json
    ├── server.js                       # Express + Socket.io server
    ├── models/                         # Mongoose schemas
    └── routes/                         # REST APIs
```

---

## 5. QUALITY CHECKLIST BEFORE COMPLETION

- [ ] All 4 views (Biller Desktop, Kitchen TV, Waiter Tab, Manager Mobile) fully functional.
- [ ] Table merge & split works cleanly on the floor map.
- [ ] Phone reservation books 10-person tables and marks them `RESERVED` (`#AF52DE`).
- [ ] Thermal receipt preview renders accurately in 80mm monospace format and triggers native print.
- [ ] Sound chime plays when a waiter submits an order to the kitchen.
- [ ] 86'd out-of-stock items immediately disable across waiter tablets.
- [ ] CRM guest allergies automatically inject into kitchen tickets in red.
- [ ] No neon, no gradients; strictly professional, flat, clean enterprise styling.
