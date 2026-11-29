import React, { useState } from 'react';
import { Plus, Trash2, Check, ShieldCheck, CreditCard, ChefHat, Utensils, type LucideIcon } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { KitchenStation, MenuCategory, StaffRole, TableZone } from '@shared/types';

const ROLE_TAG: Record<StaffRole, { Icon: LucideIcon; cls: string }> = {
  Manager: { Icon: ShieldCheck, cls: 'bg-[#AF52DE]/12 text-[#8635B2] border-[#AF52DE]/25' },
  Cashier: { Icon: CreditCard,  cls: 'bg-[#34C759]/12 text-[#1D7E36] border-[#34C759]/25' },
  Chef:    { Icon: ChefHat,     cls: 'bg-[#FF9500]/12 text-[#B86A00] border-[#FF9500]/25' },
  Waiter:  { Icon: Utensils,    cls: 'bg-[#007AFF]/12 text-[#005FCC] border-[#007AFF]/25' },
};

export default function ManagementHub() {
  const { snapshot, updateVenue, saveMenuItem, deleteMenuItem, saveTable, deleteTable } = useRestoClientStore();
  const venue = snapshot?.venue;
  const menuItems = snapshot?.menuItems ?? [];
  const tables = snapshot?.tables ?? [];
  const staff = snapshot?.staff ?? [];
  const cur = venue?.currencySymbol || '$';

  const [shopName, setShopName] = useState(venue?.restaurantName || '');
  const [currency, setCurrency] = useState(venue?.currencySymbol || '$');
  const [savedNotice, setSavedNotice] = useState(false);

  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState(12);
  const [dishCat, setDishCat] = useState<MenuCategory>('Mains');
  const [dishStation, setDishStation] = useState<KitchenStation>('Saute');

  const [tblName, setTblName] = useState('');
  const [tblCap, setTblCap] = useState(4);
  const [tblZone] = useState<TableZone>('Main Dining');

  async function saveVenue(e: React.FormEvent) {
    e.preventDefault();
    await updateVenue({ restaurantName: shopName, currencySymbol: currency });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  async function addDish(e: React.FormEvent) {
    e.preventDefault();
    if (!dishName.trim()) return;
    await saveMenuItem({
      name: dishName.trim(),
      price: dishPrice,
      category: dishCat,
      station: dishStation,
      isAvailable: true,
    });
    setDishName('');
  }

  async function addTable(e: React.FormEvent) {
    e.preventDefault();
    if (!tblName.trim()) return;
    await saveTable({ number: tblName.trim(), capacity: tblCap, zone: tblZone });
    setTblName('');
  }

  return (
    <div className="space-y-4">
      {/* Rename Venue */}
      <form onSubmit={saveVenue} className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[#1F1B16]">Venue identity</h3>
          {savedNotice && (
            <span className="text-xs font-medium text-[#16A34A] inline-flex items-center gap-1">
              <Check size={14} strokeWidth={1.5} /> Saved
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Restaurant or hotel name"
            className="flex-1 h-9 border border-[#1F1B16]/12 rounded-lg px-3 text-xs font-medium"
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="h-9 border border-[#1F1B16]/12 rounded-lg px-2 text-xs font-mono"
          >
            <option value="$">$</option>
            <option value="₹">₹</option>
            <option value="€">€</option>
            <option value="£">£</option>
          </select>
        </div>
        <button type="submit" className="w-full h-9 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium">
          Update across all screens
        </button>
      </form>

      {/* Staff Shifts */}
      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-sm font-medium text-[#1F1B16]">Staff shifts</h3>
          <span className="text-xs font-mono tabular text-[#7B7266]">
            {staff.filter((s) => s.isActive).length}/{staff.length} active
          </span>
        </div>
        <div className="divide-y divide-[#1F1B16]/[0.06]">
          {staff.map((m) => {
            const tag = ROLE_TAG[m.role] || ROLE_TAG.Waiter;
            const RoleIcon = tag.Icon;
            return (
              <div key={m.id} className="flex items-center justify-between text-xs py-2.5">
                <div className="space-y-1">
                  <p className="font-semibold text-[#1F1B16]">{m.name}</p>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-semibold ${tag.cls}`}>
                    <RoleIcon size={12} strokeWidth={1.75} />
                    <span>{m.role}{m.station && m.station !== 'None' ? ` · ${m.station}` : ''}</span>
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E554A]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: m.isActive ? '#34C759' : '#7B7266' }}
                  />
                  {m.isActive ? 'On duty' : 'Off'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Menu Builder */}
      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium text-[#1F1B16]">Menu builder</h3>
          <span className="text-xs font-mono tabular text-[#7B7266]">{menuItems.length} dishes</span>
        </div>
        <form onSubmit={addDish} className="grid grid-cols-2 gap-2">
          <input
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Dish name"
            className="col-span-2 h-9 border border-[#1F1B16]/12 rounded-lg px-3 text-xs"
          />
          <input
            type="number"
            step={0.5}
            value={dishPrice}
            onChange={(e) => setDishPrice(Number(e.target.value))}
            className="h-9 border border-[#1F1B16]/12 rounded-lg px-3 text-xs font-mono tabular"
          />
          <select
            value={dishCat}
            onChange={(e) => setDishCat(e.target.value as MenuCategory)}
            className="h-9 border border-[#1F1B16]/12 rounded-lg px-2 text-xs"
          >
            {(['Starters', 'Mains', 'Grill', 'Drinks', 'Desserts'] as MenuCategory[]).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={dishStation}
            onChange={(e) => setDishStation(e.target.value as KitchenStation)}
            className="h-9 border border-[#1F1B16]/12 rounded-lg px-2 text-xs"
          >
            {(['Grill', 'Saute', 'Fry', 'Bar', 'Pastry'] as KitchenStation[]).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button type="submit" className="h-9 flex items-center justify-center gap-1 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium">
            <Plus size={14} strokeWidth={1.5} /> Add dish
          </button>
        </form>

        <div className="max-h-40 overflow-auto divide-y divide-[#1F1B16]/[0.06]">
          {menuItems.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-2 text-xs">
              <span className="text-[#1F1B16] font-medium">
                {m.name} <span className="font-mono tabular text-[#7B7266]">{cur}{m.price.toFixed(2)}</span>
              </span>
              <button onClick={() => deleteMenuItem(m.id)} className="text-[#7B7266] hover:text-[#FF5A52] p-1">
                <Trash2 size={14} strokeWidth={1.5} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Table Editor */}
      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4 space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium text-[#1F1B16]">Tables & rooms</h3>
          <span className="text-xs font-mono tabular text-[#7B7266]">{tables.length}</span>
        </div>
        <form onSubmit={addTable} className="flex gap-2">
          <input
            value={tblName}
            onChange={(e) => setTblName(e.target.value)}
            placeholder="Table 15"
            className="flex-1 h-9 border border-[#1F1B16]/12 rounded-lg px-3 text-xs"
          />
          <input
            type="number"
            min={1}
            value={tblCap}
            onChange={(e) => setTblCap(Number(e.target.value))}
            className="w-14 h-9 border border-[#1F1B16]/12 rounded-lg px-2 text-xs font-mono tabular text-center"
          />
          <button type="submit" className="h-9 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium">
            Add
          </button>
        </form>
        <div className="max-h-36 overflow-auto divide-y divide-[#1F1B16]/[0.06]">
          {tables.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2 text-xs">
              <span className="text-[#1F1B16]">{t.number} · <span className="font-mono tabular text-[#7B7266]">{t.capacity} seats ({t.zone})</span></span>
              {t.status === 'available' && (
                <button onClick={() => deleteTable(t.id)} className="text-[#7B7266] hover:text-[#FF5A52] p-1">
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
