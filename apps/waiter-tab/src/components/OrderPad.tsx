import React, { useMemo, useState } from 'react';
import { Send, Ban, AlertTriangle, Flame, Search, UserPlus, Check, Utensils } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { MenuCategory, MenuItem, RestaurantTable, StaffMember } from '@shared/types';
import clsx from 'clsx';

const CATEGORIES: (MenuCategory | 'All')[] = ['All', 'Starters', 'Mains', 'Grill', 'Drinks', 'Desserts'];
const MODIFIER_CHIPS = ['Extra spicy', 'No onions', 'Medium rare', 'Sauce on side', 'Less ice', 'No dairy'];

const STATUS_TEXT: Record<string, string> = {
  available: 'Available',
  occupied: 'Seated',
  billed: 'Waiting to pay',
  awaiting_bus: 'Needs cleaning',
  reserved: 'Reserved',
};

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
      if (idx >= 0) return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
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
        return { ...c, note: c.note ? `${c.note}, ${mod}` : mod };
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
      guestName: table.guestName || 'Walk-in guest',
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
      <div className="flex-1 flex flex-col items-center justify-center bg-[#F7F4EE] text-[#7B7266] p-8 text-center">
        <p className="text-base font-medium text-[#1F1B16]">Select a table to open its ticket</p>
        <p className="text-xs mt-1 max-w-sm">
          View dishes already ordered for that table or tap menu items to add a new kitchen order
        </p>
      </div>
    );
  }

  const isEmptyAvailable = table.status === 'available';
  const isReserved = table.status === 'reserved';

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Center: Menu Grid */}
      <div className="flex-1 flex flex-col bg-[#F7F4EE] overflow-hidden">
        <div className="bg-white border-b border-[#1F1B16]/[0.08] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-2xl leading-none text-[#1F1B16]">{table.number}</h2>
              <span className="text-xs font-mono text-[#7B7266]">
                {table.zone} · {table.capacity} seats · {STATUS_TEXT[table.status] || table.status}
              </span>
            </div>

            {table.guestName ? (
              <p className="text-xs text-[#5E554A] mt-0.5">
                Guest: {table.guestName}{table.comments ? ` · ${table.comments}` : ''}
              </p>
            ) : isReserved && table.reservation ? (
              <p className="text-xs text-[#AF52DE] mt-0.5">
                Reserved for {table.reservation.guestName} ({table.reservation.partySize} guests at {table.reservation.time})
              </p>
            ) : (
              <p className="text-xs text-[#7B7266] mt-0.5">
                Table is open — tap dishes to start an order
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {table.guestAllergies && table.guestAllergies.length > 0 && (
              <div className="h-8 px-3 rounded-lg bg-[#FF5A52]/10 text-xs font-medium text-[#FF5A52] inline-flex items-center gap-1.5">
                <AlertTriangle size={14} strokeWidth={1.5} /> Allergy: {table.guestAllergies.join(', ')}
              </div>
            )}
            {(isEmptyAvailable || isReserved) && (
              <button
                onClick={() =>
                  seatTable(table.id, {
                    waiterId,
                    waiterName,
                    guestId: table.reservation?.guestId,
                    guestName: table.reservation?.guestName || 'Walk-in guest',
                    comments: table.reservation?.notes,
                  })
                }
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium"
              >
                <UserPlus size={14} strokeWidth={1.5} />
                <span>{isReserved ? 'Seat reserved party' : 'Seat walk-in'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Category Filter + Search */}
        <div className="bg-[#FDFBF7] border-b border-[#1F1B16]/[0.08] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto">
            {CATEGORIES.map((cat) => {
              const count = cat === 'All'
                ? menuItems.length
                : menuItems.filter((m) => m.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                    category === cat
                      ? 'bg-[#1F1B16] text-[#FDFBF7]'
                      : 'bg-white border border-[#1F1B16]/[0.08] text-[#5E554A] hover:text-[#1F1B16]'
                  }`}
                >
                  {cat} <span className="font-mono tabular opacity-70">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-44">
            <Search size={14} strokeWidth={1.5} className="absolute left-2.5 top-2 text-[#7B7266]" />
            <input
              value={dishSearch}
              onChange={(e) => setDishSearch(e.target.value)}
              placeholder="Search dishes"
              className="w-full h-8 pl-8 pr-2.5 text-xs bg-white border border-[#1F1B16]/12 rounded-lg focus:outline-none focus:border-[#007AFF]"
            />
          </div>
        </div>

        {/* Menu Cards */}
        <div className="flex-1 overflow-auto p-5">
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
                    'p-4 rounded-xl border text-left transition-colors duration-150 flex flex-col justify-between h-[112px]',
                    !item.isAvailable
                      ? 'bg-[#EFE9DF]/60 border-[#1F1B16]/[0.08] opacity-65 cursor-not-allowed'
                      : inCart
                        ? 'bg-white border-[#007AFF] shadow-[0_1px_2px_rgba(31,27,22,0.05)]'
                        : 'bg-white border-[#1F1B16]/[0.08] hover:border-[#1F1B16]/25'
                  )}
                >
                  <div className="w-full">
                    <div className="flex items-start justify-between gap-2">
                      <span className={clsx('text-sm font-bold truncate', !item.isAvailable ? 'line-through text-[#7B7266]' : 'text-[#1F1B16]')}>
                        {item.name}
                      </span>
                      {!item.isAvailable ? (
                        <span className="shrink-0 inline-flex items-center gap-1 text-xs text-[#FF5A52] font-medium">
                          <Ban size={12} strokeWidth={1.5} /> Sold out
                        </span>
                      ) : inCart ? (
                        <span className="shrink-0 text-xs font-mono tabular text-[#007AFF] font-medium">
                          +{inCart.qty}
                        </span>
                      ) : (
                        <span className="text-xs text-[#7B7266] shrink-0">{item.category}</span>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-xs text-[#7B7266] mt-0.5 line-clamp-1">{item.description}</p>
                    )}
                  </div>

                  <div className="w-full pt-2 border-t border-[#1F1B16]/[0.06] flex items-center justify-between">
                    <span className="text-sm font-mono tabular font-medium text-[#1F1B16]">{cur}{item.price.toFixed(2)}</span>
                    {item.isAvailable && recChef && (
                      <span className="text-xs font-mono tabular text-[#5E554A]">
                        {recChef.name.replace('Chef ', '')} ({recChef.activeTickets || 0})
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Rail: Table's Current Order + New Items */}
      <aside className="w-80 shrink-0 bg-[#FDFBF7] border-l border-[#1F1B16]/[0.08] flex flex-col">
        <div className="border-b border-[#1F1B16]/[0.08]">
          <div className="px-4 py-3 border-b border-[#1F1B16]/[0.06] flex items-center justify-between">
            <h3 className="text-xs font-medium text-[#5E554A] inline-flex items-center gap-1.5">
              <Utensils size={14} strokeWidth={1.5} className="text-[#7B7266]" />
              <span>{table.number} ordered dishes</span>
            </h3>
            {activeOrder && (
              <span className="text-xs font-mono tabular font-medium text-[#1F1B16]">
                {cur}{activeOrder.total.toFixed(2)}
              </span>
            )}
          </div>

          <div className="max-h-52 overflow-auto p-3 space-y-2">
            {!activeOrder || activeOrder.items.length === 0 ? (
              <p className="text-xs text-[#7B7266] py-2">
                {isEmptyAvailable
                  ? 'No dishes ordered for this table yet'
                  : 'No active kitchen items yet'}
              </p>
            ) : (
              activeOrder.items.map((oi) => (
                <div
                  key={oi.id}
                  className="p-2.5 rounded-lg border border-[#1F1B16]/[0.08] bg-white flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#1F1B16] truncate">
                      <span className="font-mono tabular">{oi.qty}×</span> {oi.name}
                    </p>
                    <p className="text-[11px] text-[#7B7266]">
                      {oi.assignedChefName || oi.station}
                    </p>
                    {oi.notes && <p className="text-[11px] text-[#5E554A]">{oi.notes}</p>}
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#5E554A] capitalize">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            oi.status === 'ready'
                              ? '#34C759'
                              : oi.status === 'cooking'
                                ? '#FF9500'
                                : '#7B7266',
                        }}
                      />
                      {oi.status}
                    </span>
                    {oi.status === 'ready' && (
                      <button
                        onClick={() => updateItemStatus(activeOrder.id, oi.id, 'served')}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#007AFF] hover:underline"
                      >
                        <Check size={12} strokeWidth={1.5} /> Serve
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="px-4 py-3 border-b border-[#1F1B16]/[0.06] flex items-center justify-between">
          <h3 className="text-xs font-medium text-[#5E554A]">New items for {table.number}</h3>
          {cart.length > 0 && (
            <button onClick={() => updateTableCart(table.id, () => [])} className="text-xs text-[#FF5A52] font-medium">
              Clear
            </button>
          )}
        </div>

        <div className="flex-1 overflow-auto p-3 space-y-2.5">
          {cart.length === 0 ? (
            <p className="text-xs text-[#7B7266] mt-4">Tap dishes in the menu to queue a new kitchen ticket</p>
          ) : (
            cart.map((c) => {
              const bestChef = getRecommendedChef(c.item);
              return (
                <div key={c.item.id} className="p-3 rounded-xl border border-[#1F1B16]/[0.08] bg-white space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1F1B16] truncate">{c.item.name}</p>
                      <p className="text-xs font-mono tabular text-[#5E554A]">{cur}{(c.item.price * c.qty).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => adjustQty(c.item.id, -1)}
                        className="w-8 h-8 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/10 font-mono text-[#1F1B16]"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-mono tabular font-medium">{c.qty}</span>
                      <button
                        onClick={() => adjustQty(c.item.id, 1)}
                        className="w-8 h-8 rounded-lg bg-[#1F1B16] text-[#FDFBF7] font-mono"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Flame size={14} strokeWidth={1.5} className="text-[#7B7266] shrink-0" />
                    <select
                      value={c.preferredChefId}
                      onChange={(e) =>
                        updateTableCart(table.id, (prev) =>
                          prev.map((x) => (x.item.id === c.item.id ? { ...x, preferredChefId: e.target.value } : x))
                        )
                      }
                      className="flex-1 h-8 text-xs bg-[#F7F4EE] border border-[#1F1B16]/10 rounded-lg px-2 text-[#1F1B16]"
                    >
                      <option value="">
                        Auto-route: {bestChef ? `${bestChef.name.replace('Chef ', '')} (${bestChef.activeTickets || 0})` : c.item.station}
                      </option>
                      {activeChefs.map((chef) => (
                        <option key={chef.id} value={chef.id}>
                          {chef.name} ({chef.station} · {chef.activeTickets || 0} active)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {MODIFIER_CHIPS.slice(0, 4).map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => appendModifier(c.item.id, chip)}
                        className="h-6 px-2 rounded text-[11px] bg-[#F7F4EE] border border-[#1F1B16]/[0.08] text-[#5E554A] hover:text-[#1F1B16]"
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
                    placeholder="Kitchen note"
                    className="w-full h-8 text-xs bg-[#F7F4EE] border border-[#1F1B16]/10 rounded-lg px-2.5 focus:outline-none focus:border-[#007AFF]"
                  />
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-4 border-t border-[#1F1B16]/[0.08] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm font-medium text-[#1F1B16]">
              <span>Subtotal</span>
              <span className="font-mono tabular">{cur}{cart.reduce((s, c) => s + c.item.price * c.qty, 0).toFixed(2)}</span>
            </div>
            <button
              disabled={sending}
              onClick={submitOrder}
              className="w-full h-10 flex items-center justify-center gap-2 rounded-lg bg-[#007AFF] text-white text-sm font-medium hover:bg-[#0066DD] disabled:opacity-50 transition-colors duration-150"
            >
              <Send size={15} strokeWidth={1.5} />
              <span>{sending ? 'Sending' : 'Send to kitchen'}</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
