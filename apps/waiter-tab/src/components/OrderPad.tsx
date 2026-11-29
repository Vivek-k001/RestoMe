import React, { useMemo, useState } from 'react';
import { Send, Ban, AlertTriangle, Flame, Search, UserPlus, CheckCircle2, Utensils } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { MenuCategory, MenuItem, RestaurantTable, StaffMember } from '@shared/types';
import clsx from 'clsx';

const CATEGORIES: (MenuCategory | 'All')[] = ['All', 'Starters', 'Mains', 'Grill', 'Drinks', 'Desserts'];
const MODIFIER_CHIPS = ['Extra Spicy', 'No Onions', 'Medium Rare', 'Sauce on Side', 'Less Ice', 'No Dairy'];

interface CartEntry {
  item: MenuItem;
  qty: number;
  note: string;
  preferredChefId: string;
}

interface Props {
  table: RestaurantTable | null;
  waiterId: string;
  waiterName: string;
}

export default function OrderPad({ table, waiterId, waiterName }: Props) {
  const { snapshot, sendOrder, updateItemStatus, seatTable } = useRestoClientStore();
  const [category, setCategory] = useState<MenuCategory | 'All'>('All');
  const [dishSearch, setDishSearch] = useState('');
  const [cartByTable, setCartByTable] = useState<Record<string, CartEntry[]>>({});
  const [sending, setSending] = useState(false);

  const menuItems = snapshot?.menuItems ?? [];
  const orders = snapshot?.orders ?? [];
  const staff = snapshot?.staff ?? [];
  const cur = snapshot?.venue.currencySymbol || '$';

  const activeChefs = useMemo(
    () =>
      staff
        .filter((s) => s.role === 'Chef' && s.isActive)
        .sort((a, b) => (a.activeTickets || 0) - (b.activeTickets || 0)),
    [staff]
  );

  const activeOrder = table
    ? orders.find((o) => o.tableId === table.id && o.payment?.status !== 'paid')
    : undefined;

  const cart = table ? (cartByTable[table.id] ?? []) : [];

  const filteredMenu = menuItems.filter((m) => {
    if (category !== 'All' && m.category !== category) return false;
    if (!dishSearch.trim()) return true;
    return m.name.toLowerCase().includes(dishSearch.toLowerCase());
  });

  function getRecommendedChef(item: MenuItem): StaffMember | undefined {
    const stationMatch = activeChefs.filter((c) => c.station === item.station);
    return stationMatch[0] || activeChefs[0];
  }

  function updateTableCart(tableId: string, updater: (prev: CartEntry[]) => CartEntry[]) {
    setCartByTable((prev) => ({
      ...prev,
      [tableId]: updater(prev[tableId] ?? []),
    }));
  }

  function addToCart(item: MenuItem) {
    if (!table || !item.isAvailable) return;
    updateTableCart(table.id, (prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { item, qty: 1, note: '', preferredChefId: '' }];
    });
  }

  function adjustQty(menuItemId: string, delta: number) {
    if (!table) return;
    updateTableCart(table.id, (prev) =>
      prev
        .map((c) => (c.item.id === menuItemId ? { ...c, qty: Math.max(0, c.qty + delta) } : c))
        .filter((c) => c.qty > 0)
    );
  }

  function appendModifier(menuItemId: string, mod: string) {
    if (!table) return;
    updateTableCart(table.id, (prev) =>
      prev.map((c) => {
        if (c.item.id !== menuItemId) return c;
        const nextNote = c.note ? `${c.note}, ${mod}` : mod;
        return { ...c, note: nextNote };
      })
    );
  }

  async function submitOrder() {
    if (!table || cart.length === 0) return;
    setSending(true);
    await sendOrder({
      tableId: table.id,
      waiterId,
      waiterName,
      guestId: table.guestId,
      guestName: table.guestName || 'Walk-in Guest',
      items: cart.map((c) => ({
        menuItemId: c.item.id,
        name: c.item.name,
        qty: c.qty,
        price: c.item.price,
        station: c.item.station,
        notes: c.note,
        preferredChefId: c.preferredChefId || undefined,
      })),
    });
    updateTableCart(table.id, () => []);
    setSending(false);
  }

  if (!table) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#F8FAFC] text-slate-400 p-6 text-center">
        <p className="text-base font-semibold text-slate-700">Select or Type a Table Name on the Left</p>
        <p className="text-xs mt-1 max-w-sm">
          Tap any occupied table to view their active dishes, or tap an available table to seat guests and send a kitchen order.
        </p>
      </div>
    );
  }

  const isEmptyAvailable = table.status === 'available';
  const isReserved = table.status === 'reserved';

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Center: Menu Pad */}
      <div className="flex-1 flex flex-col bg-[#F8FAFC] overflow-hidden">
        {/* Table Context Header */}
        <div className="bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">{table.number}</h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {table.zone} · {table.capacity} seats
              </span>
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                table.status === 'available'
                  ? 'bg-[#34C759]/15 text-[#238A3D]'
                  : table.status === 'occupied'
                    ? 'bg-[#007AFF]/15 text-[#007AFF]'
                    : table.status === 'billed'
                      ? 'bg-[#FFCC00]/20 text-[#8F6F00]'
                      : table.status === 'reserved'
                        ? 'bg-[#AF52DE]/15 text-[#AF52DE]'
                        : 'bg-[#FF5A52]/15 text-[#FF5A52]'
              }`}>
                {table.status === 'awaiting_bus' ? 'Needs Cleaning' : table.status === 'billed' ? 'Waiting to Pay' : table.status === 'occupied' ? 'Seated' : table.status}
              </span>
            </div>

            {table.guestName ? (
              <p className="text-xs text-slate-600 mt-0.5">
                Seated Guest: <span className="font-semibold text-slate-900">{table.guestName}</span>
                {table.comments && ` · Note: "${table.comments}"`}
              </p>
            ) : isReserved && table.reservation ? (
              <p className="text-xs text-[#AF52DE] font-semibold mt-0.5">
                Reserved for {table.reservation.guestName} ({table.reservation.partySize} guests at {table.reservation.time})
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-0.5">
                Empty table — tap items below to start an order (auto-seats table) or seat guests first.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {table.guestAllergies && table.guestAllergies.length > 0 && (
              <div className="px-3 py-1 rounded-lg bg-[#FF5A52]/10 border border-[#FF5A52]/40 text-xs font-bold text-[#FF5A52] flex items-center gap-1.5">
                <AlertTriangle size={13} /> Allergy: {table.guestAllergies.join(', ')}
              </div>
            )}
            {(isEmptyAvailable || isReserved) && (
              <button
                onClick={() =>
                  seatTable(table.id, {
                    waiterId,
                    waiterName,
                    guestId: table.reservation?.guestId,
                    guestName: table.reservation?.guestName || 'Walk-in Guest',
                    comments: table.reservation?.notes,
                  })
                }
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007AFF] text-white text-xs font-semibold hover:bg-[#0066DD]"
              >
                <UserPlus size={13} /> {isReserved ? 'Seat Reserved Party' : 'Seat Walk-in'}
              </button>
            )}
          </div>
        </div>

        {/* Menu Category Tabs + Dish Search */}
        <div className="bg-white border-b border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const count = cat === 'All'
                ? menuItems.length
                : menuItems.filter((m) => m.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                    category === cat
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-48">
            <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
            <input
              value={dishSearch}
              onChange={(e) => setDishSearch(e.target.value)}
              placeholder="Find dish..."
              className="w-full pl-8 pr-2.5 py-1 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#007AFF]"
            />
          </div>
        </div>

        {/* Full Restaurant Menu Grid */}
        <div className="flex-1 overflow-auto p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Restaurant Menu — Tap to add food for {table.number}
          </p>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredMenu.map((item) => {
              const inCart = cart.find((c) => c.item.id === item.id);
              const recChef = getRecommendedChef(item);
              return (
                <button
                  key={item.id}
                  disabled={!item.isAvailable}
                  onClick={() => addToCart(item)}
                  className={clsx(
                    'p-3.5 rounded-xl border text-left transition-colors flex flex-col justify-between min-h-[108px]',
                    !item.isAvailable
                      ? 'bg-slate-100 border-[#FF5A52]/40 opacity-70 cursor-not-allowed'
                      : inCart
                        ? 'bg-white border-[#007AFF] ring-1 ring-[#007AFF]/40'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className={clsx('text-sm font-bold', !item.isAvailable ? 'line-through text-slate-500' : 'text-slate-900')}>
                        {item.name}
                      </span>
                      {!item.isAvailable ? (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FF5A52] text-white">
                          <Ban size={10} /> SOLD OUT
                        </span>
                      ) : inCart ? (
                        <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#007AFF] text-white">
                          +{inCart.qty}
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-slate-400">{item.category}</span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{item.description}</p>
                    )}
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-sm font-bold text-[#007AFF]">{cur}{item.price.toFixed(2)}</span>
                    {item.isAvailable && recChef && (
                      <span className="text-[10px] font-semibold text-[#238A3D] bg-[#34C759]/10 px-1.5 py-0.5 rounded">
                        {recChef.name.replace('Chef ', '')} ({recChef.activeTickets || 0}q)
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Sidebar: THIS Table's Current Order + New Items Cart */}
      <aside className="w-80 shrink-0 bg-white border-l border-slate-200 flex flex-col">
        {/* Section 1: What THIS table has ALREADY ordered */}
        <div className="border-b border-slate-200 bg-slate-50/70">
          <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Utensils size={12} className="text-[#007AFF]" />
              {table.number} Ordered Dishes
            </h3>
            {activeOrder && (
              <span className="text-xs font-bold text-[#007AFF]">
                {cur}{activeOrder.total.toFixed(2)}
              </span>
            )}
          </div>

          <div className="max-h-52 overflow-auto p-3 space-y-2">
            {!activeOrder || activeOrder.items.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-2">
                {isEmptyAvailable
                  ? `${table.number} is empty — no dishes ordered yet.`
                  : `No dishes sent to kitchen for ${table.number} yet.`}
              </p>
            ) : (
              activeOrder.items.map((oi) => (
                <div
                  key={oi.id}
                  className="p-2 rounded-lg border border-slate-200 bg-white flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {oi.qty}× {oi.name}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Chef: {oi.assignedChefName || oi.station}
                    </p>
                    {oi.notes && <p className="text-[10px] text-slate-500 italic">↳ {oi.notes}</p>}
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${
                      oi.status === 'ready'
                        ? 'bg-[#34C759] text-white'
                        : oi.status === 'cooking'
                          ? 'bg-[#FF9500]/20 text-[#B86A00]'
                          : oi.status === 'served'
                            ? 'bg-slate-200 text-slate-500'
                            : 'bg-slate-200 text-slate-700'
                    }`}>
                      {oi.status}
                    </span>
                    {oi.status === 'ready' && (
                      <button
                        onClick={() => updateItemStatus(activeOrder.id, oi.id, 'served')}
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#007AFF] hover:underline"
                      >
                        <CheckCircle2 size={10} /> Serve
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Section 2: New Items Being Added to THIS Table */}
        <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Add New Dishes ({table.number})
          </h3>
          {cart.length > 0 && (
            <button onClick={() => updateTableCart(table.id, () => [])} className="text-xs text-[#FF5A52] font-semibold">
              Clear
            </button>
          )}
        </div>

        <div className="flex-1 overflow-auto p-3 space-y-2.5">
          {cart.length === 0 ? (
            <p className="text-xs text-slate-400 text-center mt-6">
              Tap dishes in the menu to add to {table.number}'s next ticket.
            </p>
          ) : (
            cart.map((c) => {
              const bestChef = getRecommendedChef(c.item);
              return (
                <div key={c.item.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{c.item.name}</p>
                      <p className="text-xs font-semibold text-[#007AFF]">{cur}{(c.item.price * c.qty).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => adjustQty(c.item.id, -1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-300 font-bold text-slate-700"
                      >
                        −
                      </button>
                      <span className="w-5 text-center text-sm font-bold">{c.qty}</span>
                      <button
                        onClick={() => adjustQty(c.item.id, 1)}
                        className="w-7 h-7 rounded-lg bg-[#007AFF] text-white font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Allocate to Chef (Auto Ready / Finishing Soon OR Manual Pick) */}
                  <div className="flex items-center gap-1.5">
                    <Flame size={12} className="text-[#FF9500] shrink-0" />
                    <select
                      value={c.preferredChefId}
                      onChange={(e) =>
                        updateTableCart(table.id, (prev) =>
                          prev.map((x) => (x.item.id === c.item.id ? { ...x, preferredChefId: e.target.value } : x))
                        )
                      }
                      className="flex-1 text-[11px] bg-white border border-slate-200 rounded px-2 py-1 font-medium text-slate-700"
                    >
                      <option value="">
                        Auto-Route: {bestChef ? `${bestChef.name} (${bestChef.activeTickets || 0} active)` : c.item.station}
                      </option>
                      {activeChefs.map((chef) => (
                        <option key={chef.id} value={chef.id}>
                          {chef.name} ({chef.station} · {chef.activeTickets || 0}q · ~{chef.estimatedFinishMins || 0}m)
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Modifier Chips */}
                  <div className="flex flex-wrap gap-1">
                    {MODIFIER_CHIPS.slice(0, 4).map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => appendModifier(c.item.id, chip)}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 hover:border-[#007AFF]"
                      >
                        +{chip}
                      </button>
                    ))}
                  </div>

                  <input
                    value={c.note}
                    onChange={(e) =>
                      updateTableCart(table.id, (prev) =>
                        prev.map((x) => (x.item.id === c.item.id ? { ...x, note: e.target.value } : x))
                      )
                    }
                    placeholder="Custom chef notes..."
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#007AFF]"
                  />
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-3.5 border-t border-slate-200 bg-slate-50 space-y-2.5">
            <div className="flex items-center justify-between text-sm font-bold text-slate-900">
              <span>New Ticket Subtotal</span>
              <span>{cur}{cart.reduce((s, c) => s + c.item.price * c.qty, 0).toFixed(2)}</span>
            </div>
            <button
              disabled={sending}
              onClick={submitOrder}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#007AFF] text-white text-sm font-bold hover:bg-[#0066DD] disabled:opacity-50"
            >
              <Send size={15} /> {sending ? 'Sending...' : 'Send to Kitchen & Allocate Chef'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
