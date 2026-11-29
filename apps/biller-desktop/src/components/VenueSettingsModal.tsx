import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { TableZone } from '@shared/types';

interface Props {
  onClose: () => void;
}

export default function VenueSettingsModal({ onClose }: Props) {
  const { snapshot, updateVenue, saveTable } = useRestoClientStore();
  const venue = snapshot?.venue;

  const [name, setName] = useState(venue?.restaurantName || 'RestoMe Bistro & Hotel');
  const [tagline, setTagline] = useState(venue?.tagline || '');
  const [currency, setCurrency] = useState(venue?.currencySymbol || '$');
  const [taxRate, setTaxRate] = useState(venue?.taxRatePercent ?? 8.5);
  const [svcRate, setSvcRate] = useState(venue?.serviceChargePercent ?? 5);
  const [footer, setFooter] = useState(venue?.receiptFooter || '');

  // Quick Add Table
  const [newTblName, setNewTblName] = useState('');
  const [newTblZone, setNewTblZone] = useState<TableZone>('Main Dining');
  const [newTblCap, setNewTblCap] = useState(4);

  async function saveVenue(e: React.FormEvent) {
    e.preventDefault();
    await updateVenue({
      restaurantName: name,
      tagline,
      currencySymbol: currency,
      taxRatePercent: taxRate,
      serviceChargePercent: svcRate,
      receiptFooter: footer,
    });
    onClose();
  }

  async function addTable() {
    if (!newTblName.trim()) return;
    await saveTable({ number: newTblName.trim(), zone: newTblZone, capacity: newTblCap });
    setNewTblName('');
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Customize Shop & Venue Settings</h2>
            <p className="text-xs text-slate-500">Renaming updates all Desktop, Kitchen TV, Waiter & Manager screens live.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={saveVenue} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Shop / Restaurant / Hotel Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-[#007AFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tagline / Subtitle</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="$">$ (USD)</option>
                <option value="₹">₹ (INR)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tax (%)</label>
              <input
                type="number"
                step={0.1}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Service (%)</label>
              <input
                type="number"
                step={0.1}
                value={svcRate}
                onChange={(e) => setSvcRate(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Thermal Receipt Footer</label>
            <input
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-lg bg-[#007AFF] text-white text-sm font-semibold hover:bg-[#0066DD]"
          >
            Save & Sync Across All Devices
          </button>
        </form>

        {/* Quick Add Table */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Add New Table / Room</h3>
          <div className="flex gap-2">
            <input
              value={newTblName}
              onChange={(e) => setNewTblName(e.target.value)}
              placeholder="Table 14"
              className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
            />
            <select
              value={newTblZone}
              onChange={(e) => setNewTblZone(e.target.value as TableZone)}
              className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
            >
              {(venue?.zones ?? ['Main Dining', 'Outdoor Patio', 'VIP Lounge', 'Hotel Rooms']).map((z) => (
                <option key={z} value={z}>{z}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={20}
              value={newTblCap}
              onChange={(e) => setNewTblCap(Number(e.target.value))}
              className="w-16 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center"
            />
            <button
              type="button"
              onClick={addTable}
              className="px-3 py-1.5 rounded-lg bg-[#34C759] text-white text-xs font-semibold flex items-center gap-1"
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
