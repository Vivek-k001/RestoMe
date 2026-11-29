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
    <div className="fixed inset-0 bg-[#1F1B16]/40 flex items-center justify-center z-50 p-4">
      <div className="bg-[#FDFBF7] rounded-2xl border border-[#1F1B16]/[0.08] shadow-[0_8px_24px_rgba(31,27,22,0.10)] w-full max-w-lg p-6 max-h-[90vh] overflow-auto">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-lg font-medium text-[#1F1B16]">Venue settings</h2>
            <p className="text-xs text-[#7B7266] mt-0.5">Updates apply live across all connected screens</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7B7266] hover:bg-[#EFE9DF]">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={saveVenue} className="space-y-4">
          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Venue name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-medium focus:outline-none focus:border-[#007AFF]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Tagline</label>
            <input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm"
              >
                <option value="$">$ USD</option>
                <option value="₹">₹ INR</option>
                <option value="€">€ EUR</option>
                <option value="£">£ GBP</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Tax (%)</label>
              <input
                type="number"
                step={0.1}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-mono tabular"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Service (%)</label>
              <input
                type="number"
                step={0.1}
                value={svcRate}
                onChange={(e) => setSvcRate(Number(e.target.value))}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-mono tabular"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Receipt footer</label>
            <input
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full h-9 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-sm font-medium hover:bg-[#332D25]"
          >
            Save changes
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#1F1B16]/[0.08]">
          <h3 className="text-xs font-mono text-[#7B7266] mb-2">Add table or room</h3>
          <div className="flex gap-2">
            <input
              value={newTblName}
              onChange={(e) => setNewTblName(e.target.value)}
              placeholder="Table 14"
              className="flex-1 h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm"
            />
            <select
              value={newTblZone}
              onChange={(e) => setNewTblZone(e.target.value as TableZone)}
              className="h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-2 text-xs"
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
              className="w-16 h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-2 text-sm font-mono text-center"
            />
            <button
              type="button"
              onClick={addTable}
              className="h-9 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium inline-flex items-center gap-1"
            >
              <Plus size={14} strokeWidth={1.5} /> Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
