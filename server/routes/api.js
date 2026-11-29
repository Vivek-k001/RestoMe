const express = require('express');
const { writeState, readState, pickBestChef, recalcOrderTotals, isMongoConnected } = require('../db/storeEngine');

function createApiRouter(broadcastState) {
  const router = express.Router();

  // Health & full snapshot
  router.get('/health', (_req, res) => {
    res.json({ ok: true, mongo: isMongoConnected(), timestamp: new Date().toISOString() });
  });

  router.get('/state', async (_req, res) => {
    res.json(await readState());
  });

  // ── Venue Customization (Rename shop, change currency, tax, zones) ───────
  router.put('/venue', async (req, res) => {
    const state = await writeState((s) => {
      s.venue = { ...s.venue, ...req.body };
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  // ── Tables: CRUD, Reserve, Seat, Merge, Split, Transfer, Clean ───────────
  router.post('/tables', async (req, res) => {
    const tbl = req.body;
    const state = await writeState((s) => {
      const idx = s.tables.findIndex((t) => t.id === tbl.id);
      if (idx >= 0) s.tables[idx] = { ...s.tables[idx], ...tbl };
      else s.tables.push({ status: 'available', ...tbl, id: tbl.id || `T${Date.now()}` });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.delete('/tables/:id', async (req, res) => {
    const state = await writeState((s) => {
      s.tables = s.tables.filter((t) => t.id !== req.params.id);
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/:id/reserve', async (req, res) => {
    const reservation = req.body;
    const state = await writeState((s) => {
      s.tables = s.tables.map((t) =>
        t.id === req.params.id
          ? { ...t, status: 'reserved', reservation, comments: reservation.notes }
          : t
      );
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/:id/seat', async (req, res) => {
    const { guestId, guestName, guestTier, guestAllergies, waiterId, waiterName, comments } = req.body;
    const state = await writeState((s) => {
      const crm = guestId ? s.crmProfiles.find((g) => g.id === guestId) : null;
      const gName = guestName || crm?.name || s.tables.find((t) => t.id === req.params.id)?.reservation?.guestName || 'Walk-in Guest';
      const gTier = guestTier || crm?.tier;
      const gAllergies = guestAllergies?.length ? guestAllergies : (crm?.allergies || []);
      const resNotes = s.tables.find((t) => t.id === req.params.id)?.reservation?.notes;

      s.tables = s.tables.map((t) =>
        t.id === req.params.id
          ? {
              ...t,
              status: 'occupied',
              seatedAt: new Date().toISOString(),
              reservation: undefined,
              guestId: guestId || crm?.id,
              guestName: gName,
              guestTier: gTier,
              guestAllergies: gAllergies,
              assignedWaiterId: waiterId || t.assignedWaiterId,
              assignedWaiterName: waiterName || t.assignedWaiterName,
              comments: comments || resNotes || t.comments,
            }
          : t
      );
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/merge', async (req, res) => {
    const { tableIds } = req.body;
    if (!Array.isArray(tableIds) || tableIds.length < 2) {
      return res.status(400).json({ error: 'Select at least 2 tables to merge' });
    }
    const state = await writeState((s) => {
      const selected = s.tables.filter((t) => tableIds.includes(t.id));
      const parent = selected[0];
      if (!parent) return s;
      const children = selected.slice(1).map((t) => t.id);
      const totalCapacity = selected.reduce((sum, t) => sum + t.capacity, 0);
      const combinedName = selected.map((t) => t.number.replace('Table ', 'T')).join('+');

      s.tables = s.tables.map((t) => {
        if (t.id === parent.id) {
          return {
            ...t,
            originalCapacity: t.originalCapacity || t.capacity,
            originalNumber: t.originalNumber || t.number,
            capacity: totalCapacity,
            number: `Merged ${combinedName}`,
            mergedWith: [...(t.mergedWith || []), ...children],
            isMergeParent: true,
          };
        }
        if (children.includes(t.id)) {
          return { ...t, status: 'occupied' };
        }
        return t;
      });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/:id/split', async (req, res) => {
    const state = await writeState((s) => {
      const parent = s.tables.find((t) => t.id === req.params.id);
      if (!parent?.mergedWith?.length) return s;
      const childIds = parent.mergedWith;
      s.tables = s.tables.map((t) => {
        if (t.id === parent.id) {
          return {
            ...t,
            capacity: t.originalCapacity || Math.max(2, Math.floor(t.capacity / (1 + childIds.length))),
            number: t.originalNumber || t.number.replace('Merged ', '').split('+')[0],
            mergedWith: undefined,
            isMergeParent: undefined,
            status: 'available',
          };
        }
        if (childIds.includes(t.id)) {
          return { ...t, status: 'available' };
        }
        return t;
      });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/transfer', async (req, res) => {
    const { fromTableId, toTableId } = req.body;
    const state = await writeState((s) => {
      const fromTbl = s.tables.find((t) => t.id === fromTableId);
      const toTbl = s.tables.find((t) => t.id === toTableId);
      if (!fromTbl || !toTbl || toTbl.status !== 'available') return s;

      s.orders = s.orders.map((o) =>
        o.tableId === fromTableId && o.payment?.status !== 'paid'
          ? { ...o, tableId: toTableId, tableNumber: toTbl.number, updatedAt: new Date().toISOString() }
          : o
      );

      s.tables = s.tables.map((t) => {
        if (t.id === toTableId) {
          return {
            ...t,
            status: fromTbl.status,
            seatedAt: fromTbl.seatedAt,
            currentOrderId: fromTbl.currentOrderId,
            guestId: fromTbl.guestId,
            guestName: fromTbl.guestName,
            guestTier: fromTbl.guestTier,
            guestAllergies: fromTbl.guestAllergies,
            assignedWaiterId: fromTbl.assignedWaiterId,
            assignedWaiterName: fromTbl.assignedWaiterName,
            comments: fromTbl.comments,
          };
        }
        if (t.id === fromTableId) {
          return {
            ...t,
            status: 'awaiting_bus',
            seatedAt: undefined,
            currentOrderId: undefined,
            guestId: undefined,
            guestName: undefined,
            guestTier: undefined,
            guestAllergies: undefined,
            assignedWaiterId: undefined,
            assignedWaiterName: undefined,
            comments: undefined,
          };
        }
        return t;
      });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/:id/request-bill', async (req, res) => {
    const state = await writeState((s) => {
      s.tables = s.tables.map((t) => (t.id === req.params.id ? { ...t, status: 'billed' } : t));
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/tables/:id/clean', async (req, res) => {
    const state = await writeState((s) => {
      const tbl = s.tables.find((t) => t.id === req.params.id);
      const childIds = tbl?.isMergeParent ? tbl.mergedWith || [] : [];
      s.tables = s.tables.map((t) => {
        if (t.id === req.params.id) {
          return {
            ...t,
            status: 'available',
            seatedAt: undefined,
            currentOrderId: undefined,
            guestId: undefined,
            guestName: undefined,
            guestTier: undefined,
            guestAllergies: undefined,
            assignedWaiterId: undefined,
            assignedWaiterName: undefined,
            comments: undefined,
            capacity: t.originalCapacity || t.capacity,
            number: t.originalNumber || t.number,
            mergedWith: undefined,
            isMergeParent: undefined,
          };
        }
        if (childIds.includes(t.id)) {
          return { ...t, status: 'available' };
        }
        return t;
      });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  // ── Orders: Send to Kitchen (Smart Chef Routing + BOM Depletion + Allergies) ──
  router.post('/orders/send', async (req, res) => {
    const { tableId, waiterId, waiterName, items, guestName, guestId } = req.body;
    let isNewOrder = false;
    const state = await writeState((s) => {
      const table = s.tables.find((t) => t.id === tableId);
      if (!table) return s;

      const crm = (guestId || table.guestId)
        ? s.crmProfiles.find((g) => g.id === (guestId || table.guestId))
        : null;
      const allergies = Array.from(new Set([...(table.guestAllergies || []), ...(crm?.allergies || [])]));

      // Build order items with smart chef allocation & BOM inventory depletion
      const builtItems = items.map((reqItem, idx) => {
        const menu = s.menuItems.find((m) => m.id === reqItem.menuItemId);
        const station = menu?.station || reqItem.station || 'Grill';
        const bestChef = pickBestChef(s.staff, s.orders, station, reqItem.preferredChefId);

        // Deduct raw ingredients from kitchen stock
        if (menu?.recipeBOM?.length) {
          menu.recipeBOM.forEach((bom) => {
            s.inventory = s.inventory.map((inv) =>
              inv.id === bom.ingredientId
                ? { ...inv, currentStock: Math.max(0, +(inv.currentStock - bom.qtyNeeded * reqItem.qty).toFixed(2)) }
                : inv
            );
          });
        }

        return {
          id: `OI${Date.now()}${idx}`,
          menuItemId: reqItem.menuItemId,
          name: menu?.name || reqItem.name,
          qty: reqItem.qty,
          price: menu?.price ?? reqItem.price,
          station,
          notes: reqItem.notes || '',
          allergyWarnings: allergies,
          status: 'pending',
          assignedChefId: bestChef?.id,
          assignedChefName: bestChef?.name || `${station} Station`,
          sentAt: new Date().toISOString(),
        };
      });

      const existingIdx = s.orders.findIndex(
        (o) => o.tableId === tableId && (!o.payment || o.payment.status !== 'paid')
      );

      let orderId;
      if (existingIdx >= 0) {
        const prev = s.orders[existingIdx];
        const merged = {
          ...prev,
          items: [...prev.items, ...builtItems],
          allergyWarnings: Array.from(new Set([...prev.allergyWarnings, ...allergies])),
          updatedAt: new Date().toISOString(),
        };
        s.orders[existingIdx] = recalcOrderTotals(merged, s.venue);
        orderId = prev.id;
      } else {
        isNewOrder = true;
        orderId = `O${Date.now()}`;
        const fresh = recalcOrderTotals(
          {
            id: orderId,
            tableId,
            tableNumber: table.number,
            waiterId: waiterId || table.assignedWaiterId || 'W01',
            waiterName: waiterName || table.assignedWaiterName || 'Waiter',
            guestId: crm?.id || table.guestId,
            guestName: guestName || table.guestName || crm?.name || 'Walk-in Guest',
            guestTier: crm?.tier || table.guestTier,
            items: builtItems,
            allergyWarnings: allergies,
            discount: 0,
            tip: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          s.venue
        );
        s.orders.push(fresh);
      }

      s.tables = s.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status: t.status === 'billed' ? 'billed' : 'occupied',
              currentOrderId: orderId,
              seatedAt: t.seatedAt || new Date().toISOString(),
              assignedWaiterId: waiterId || t.assignedWaiterId,
              assignedWaiterName: waiterName || t.assignedWaiterName,
              guestName: guestName || t.guestName || crm?.name,
              guestId: crm?.id || t.guestId,
              guestTier: crm?.tier || t.guestTier,
              guestAllergies: allergies,
            }
          : t
      );

      return s;
    });
    broadcastState(state, { newOrderBell: true, isNewOrder });
    res.json(state);
  });

  router.patch('/orders/:orderId/items/:itemId/status', async (req, res) => {
    const { status } = req.body;
    const state = await writeState((s) => {
      s.orders = s.orders.map((o) =>
        o.id === req.params.orderId
          ? {
              ...o,
              items: o.items.map((i) => (i.id === req.params.itemId ? { ...i, status } : i)),
              updatedAt: new Date().toISOString(),
            }
          : o
      );
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/orders/:orderId/settle', async (req, res) => {
    const { method, splitMode, splitCount, roomNumber, signatureDataUrl, discount, tip } = req.body;
    const state = await writeState((s) => {
      const idx = s.orders.findIndex((o) => o.id === req.params.orderId);
      if (idx < 0) return s;

      const updatedOrder = recalcOrderTotals(
        {
          ...s.orders[idx],
          discount: discount ?? s.orders[idx].discount ?? 0,
          tip: tip ?? s.orders[idx].tip ?? 0,
          payment: {
            method,
            status: 'paid',
            splitMode: splitMode || 'full',
            splitCount: splitCount || 1,
            roomNumber,
            signatureDataUrl,
            paidAt: new Date().toISOString(),
          },
          updatedAt: new Date().toISOString(),
        },
        s.venue
      );
      s.orders[idx] = updatedOrder;

      // Clear table to awaiting_bus (dirty -> awaiting cleaning -> clean -> available)
      s.tables = s.tables.map((t) =>
        t.id === updatedOrder.tableId
          ? {
              ...t,
              status: 'awaiting_bus',
              currentOrderId: undefined,
              seatedAt: undefined,
              guestId: undefined,
              guestName: undefined,
              guestTier: undefined,
              guestAllergies: undefined,
              assignedWaiterId: undefined,
              assignedWaiterName: undefined,
              comments: undefined,
            }
          : t
      );

      // Auto-update CRM profile visits, lifetimeSpend, tier promotion & diningHistory!
      if (updatedOrder.guestId) {
        s.crmProfiles = s.crmProfiles.map((g) => {
          if (g.id !== updatedOrder.guestId) return g;
          const totalVisits = g.totalVisits + 1;
          const lifetimeSpend = +(g.lifetimeSpend + updatedOrder.total).toFixed(2);
          let tier = g.tier;
          if (totalVisits >= 10 || lifetimeSpend >= 1000) tier = 'VIP Gold';
          else if (totalVisits >= 3) tier = 'Regular';
          return {
            ...g,
            totalVisits,
            lifetimeSpend,
            tier,
            diningHistory: [
              {
                date: new Date().toISOString().split('T')[0],
                tableNumber: updatedOrder.tableNumber,
                total: updatedOrder.total,
                items: updatedOrder.items.map((i) => i.name),
              },
              ...(g.diningHistory || []),
            ].slice(0, 20),
          };
        });
      }

      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  // ── Menu & 86'd Out of Stock ──────────────────────────────────────────────
  router.post('/menu/:id/toggle-86', async (req, res) => {
    const state = await writeState((s) => {
      s.menuItems = s.menuItems.map((m) =>
        m.id === req.params.id ? { ...m, isAvailable: !m.isAvailable } : m
      );
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/menu', async (req, res) => {
    const item = req.body;
    const state = await writeState((s) => {
      const idx = s.menuItems.findIndex((m) => m.id === item.id);
      if (idx >= 0) s.menuItems[idx] = { ...s.menuItems[idx], ...item };
      else s.menuItems.push({ isAvailable: true, recipeBOM: [], ...item, id: item.id || `M${Date.now()}` });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.delete('/menu/:id', async (req, res) => {
    const state = await writeState((s) => {
      s.menuItems = s.menuItems.filter((m) => m.id !== req.params.id);
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  // ── Inventory & Leftovers ─────────────────────────────────────────────────
  router.post('/inventory/:id/adjust', async (req, res) => {
    const { delta } = req.body;
    const state = await writeState((s) => {
      s.inventory = s.inventory.map((i) =>
        i.id === req.params.id ? { ...i, currentStock: Math.max(0, +(i.currentStock + Number(delta)).toFixed(2)) } : i
      );
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/inventory', async (req, res) => {
    const item = req.body;
    const state = await writeState((s) => {
      const idx = s.inventory.findIndex((i) => i.id === item.id);
      if (idx >= 0) s.inventory[idx] = { ...s.inventory[idx], ...item };
      else s.inventory.push({ ...item, id: item.id || `I${Date.now()}` });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/leftovers', async (req, res) => {
    const entry = {
      id: `LO${Date.now()}`,
      date: new Date().toISOString(),
      ...req.body,
    };
    const state = await writeState((s) => {
      s.leftovers.unshift(entry);
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  // ── Staff Shifts & Opening Checklist ──────────────────────────────────────
  router.post('/staff/:id/checkin', async (req, res) => {
    const state = await writeState((s) => {
      s.staff = s.staff.map((m) =>
        m.id === req.params.id
          ? { ...m, isActive: true, checkInTime: new Date().toISOString(), checkOutTime: undefined }
          : m
      );
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/staff/:id/checkout', async (req, res) => {
    const state = await writeState((s) => {
      s.staff = s.staff.map((m) => {
        if (m.id !== req.params.id) return m;
        const hrs = m.checkInTime
          ? +((Date.now() - new Date(m.checkInTime).getTime()) / 3600000).toFixed(2)
          : 0;
        return {
          ...m,
          isActive: false,
          checkOutTime: new Date().toISOString(),
          totalHoursToday: +((m.totalHoursToday || 0) + hrs).toFixed(2),
        };
      });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.post('/staff', async (req, res) => {
    const member = req.body;
    const state = await writeState((s) => {
      const idx = s.staff.findIndex((m) => m.id === member.id);
      if (idx >= 0) s.staff[idx] = { ...s.staff[idx], ...member };
      else s.staff.push({ isActive: false, totalHoursToday: 0, ...member, id: member.id || `S${Date.now()}` });
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  router.put('/checklist', async (req, res) => {
    const state = await writeState((s) => {
      s.checklist = { ...s.checklist, ...req.body };
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  // ── Guest CRM ─────────────────────────────────────────────────────────────
  router.post('/crm', async (req, res) => {
    const profile = req.body;
    const state = await writeState((s) => {
      const idx = s.crmProfiles.findIndex((g) => g.id === profile.id);
      if (idx >= 0) {
        s.crmProfiles[idx] = { ...s.crmProfiles[idx], ...profile };
      } else {
        s.crmProfiles.unshift({
          tier: 'New',
          totalVisits: 0,
          lifetimeSpend: 0,
          allergies: [],
          preferences: [],
          diningHistory: [],
          ...profile,
          id: profile.id || `G${Date.now()}`,
        });
      }
      return s;
    });
    broadcastState(state);
    res.json(state);
  });

  return router;
}

module.exports = { createApiRouter };
