import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { KitchenStation, MenuCategory, TableZone } from '@shared/types';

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

  // Add Menu Dish
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState(12);
  const [dishCat, setDishCat] = useState<MenuCategory>('Mains');
  const [dishStation, setDishStation] = useState<KitchenStation>('Saute');

  // Add Table
  const [tblName, setTblName] = useState('');
  const [tblCap, setTblCap] = useState(4);
  const [tblZone, setTblZone] = useState<TableZone>('Main Dining');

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
      {/* Rename Shop / Currency */}
      <form onSubmit={saveVenue} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Venue Identity & Currency</h3>
          {savedNotice && (
            <span className="text-[11px] font-bold text-[#34C759] flex items-center gap-1">
              <CheckCircle2 size={12} /> Synced!
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <input
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Restaurant / Hotel Name"
            className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="border border-slate-200 rounded-lg px-2 py-2 text-xs font-semibold"
          >
            <option value="$">$</option>
            <option value="₹">₹</option>
            <option value="€">€</option>
            <option value="£">£</option>
          </select>
        </div>
        <button type="submit" className="w-full py-2 rounded-lg bg-[#007AFF] text-white text-xs font-bold">
          Update Venue Across All Apps
        </button>
      </form>

      {/* Staff Shifts */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
          Staff Shift Status ({staff.filter((s) => s.isActive).length}/{staff.length} On Duty)
        </h3>
        <div className="space-y-2">
          {staff.map((m) => (
            <div key={m.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
              <div>
                <p className="font-semibold text-slate-800">{m.name}</p>
                <p className="text-[11px] text-slate-400">{m.role}{m.station && m.station !== 'None' ? ` · ${m.station}` : ''}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                m.isActive ? 'bg-[#34C759]/15 text-[#238A3D]' : 'bg-slate-100 text-slate-400'
              }`}>
                {m.isActive ? 'On Duty' : 'Off'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Menu Editor */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Menu Builder ({menuItems.length} dishes)</h3>
        <form onSubmit={addDish} className="grid grid-cols-2 gap-2">
          <input
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Dish name"
            className="col-span-2 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            type="number"
            step={0.5}
            value={dishPrice}
            onChange={(e) => setDishPrice(Number(e.target.value))}
            className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <select
            value={dishCat}
            onChange={(e) => setDishCat(e.target.value as MenuCategory)}
            className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
          >
            {(['Starters', 'Mains', 'Grill', 'Drinks', 'Desserts'] as MenuCategory[]).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={dishStation}
            onChange={(e) => setDishStation(e.target.value as KitchenStation)}
            className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
          >
            {(['Grill', 'Saute', 'Fry', 'Bar', 'Pastry'] as KitchenStation[]).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button type="submit" className="flex items-center justify-center gap-1 rounded-lg bg-[#34C759] text-white text-xs font-bold">
            <Plus size={12} /> Add Dish
          </button>
        </form>

        <div className="max-h-40 overflow-auto divide-y divide-slate-100">
          {menuItems.map((m) => (
            <div key={m.id} className="flex items-center justify-between py-1.5 text-xs">
              <span className="font-medium text-slate-700">{m.name} ({cur}{m.price.toFixed(2)})</span>
              <button onClick={() => deleteMenuItem(m.id)} className="text-slate-400 hover:text-[#FF5A52] p-1">
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Table Editor */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Tables & Rooms ({tables.length})</h3>
        <form onSubmit={addTable} className="flex gap-1.5">
          <input
            value={tblName}
            onChange={(e) => setTblName(e.target.value)}
            placeholder="Table 15"
            className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            type="number"
            min={1}
            value={tblCap}
            onChange={(e) => setTblCap(Number(e.target.value))}
            className="w-12 border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-center"
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#007AFF] text-white text-xs font-bold">
            Add
          </button>
        </form>
        <div className="max-h-36 overflow-auto divide-y divide-slate-100">
          {tables.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-1.5 text-xs">
              <span className="text-slate-700">{t.number} · {t.capacity}p ({t.zone})</span>
              {t.status === 'available' && (
                <button onClick={() => deleteTable(t.id)} className="text-slate-400 hover:text-[#FF5A52] p-1">
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
