import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable } from '@shared/types';

interface Props {
  table: RestaurantTable;
  onClose: () => void;
}

export default function SeatGuestModal({ table, onClose }: Props) {
  const { snapshot, seatTable } = useRestoClientStore();
  const crmProfiles = snapshot?.crmProfiles ?? [];
  const waiters = (snapshot?.staff ?? []).filter((s) => s.role === 'Waiter');

  const [guestId, setGuestId] = useState<string>('');
  const [guestName, setGuestName] = useState<string>('');
  const [waiterId, setWaiterId] = useState<string>(waiters.find((w) => w.isActive)?.id || waiters[0]?.id || '');
  const [comments, setComments] = useState<string>('');

  const selectedCrm = crmProfiles.find((g) => g.id === guestId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const w = waiters.find((x) => x.id === waiterId);
    await seatTable(table.id, {
      guestId: guestId || undefined,
      guestName: guestName || selectedCrm?.name || 'Walk-in Guest',
      guestAllergies: selectedCrm?.allergies || [],
      waiterId: w?.id,
      waiterName: w?.name,
      comments,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Seat Guests — {table.number}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{table.zone} · {table.capacity} seats</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Link Returning Guest (CRM)</label>
            <select
              value={guestId}
              onChange={(e) => {
                setGuestId(e.target.value);
                const found = crmProfiles.find((g) => g.id === e.target.value);
                if (found) setGuestName(found.name);
              }}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
            >
              <option value="">— Walk-in Guest (No CRM Profile) —</option>
              {crmProfiles.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.tier} · {g.phone})
                </option>
              ))}
            </select>
          </div>

          {selectedCrm && selectedCrm.allergies.length > 0 && (
            <div className="p-2.5 rounded-lg bg-[#FF5A52]/10 border border-[#FF5A52]/30 text-xs text-[#FF5A52] font-semibold flex items-center gap-1.5">
              <AlertTriangle size={14} />
              Auto-Allergy Flag: {selectedCrm.allergies.join(', ')} (Will alert Kitchen TV)
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Guest / Table Label</label>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
              placeholder="Walk-in Party (4) or Guest Name"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Assign Waiter</label>
            <select
              value={waiterId}
              onChange={(e) => setWaiterId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
            >
              {waiters.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isActive ? '(On Duty)' : '(Off Duty)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Table Notes</label>
            <input
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
              placeholder="Optional notes (e.g. needs water immediately)"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600">
              Cancel
            </button>
            <button type="submit" className="flex-1 py-2 rounded-lg bg-[#007AFF] text-white text-sm font-semibold hover:bg-[#0066DD]">
              Seat Table
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
