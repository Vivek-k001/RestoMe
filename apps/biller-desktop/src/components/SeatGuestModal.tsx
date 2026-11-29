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
      guestName: guestName || selectedCrm?.name || 'Walk-in guest',
      guestAllergies: selectedCrm?.allergies || [],
      waiterId: w?.id,
      waiterName: w?.name,
      comments,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-[#1F1B16]/40 flex items-center justify-center z-50 p-4">
      <div className="bg-[#FDFBF7] rounded-2xl border border-[#1F1B16]/[0.08] shadow-[0_8px_24px_rgba(31,27,22,0.10)] w-full max-w-md p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-lg font-medium text-[#1F1B16]">Seat {table.number}</h2>
            <p className="text-xs text-[#7B7266] mt-0.5">{table.zone} · {table.capacity} seats</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7B7266] hover:bg-[#EFE9DF]">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Returning guest profile</label>
            <select
              value={guestId}
              onChange={(e) => {
                setGuestId(e.target.value);
                const found = crmProfiles.find((g) => g.id === e.target.value);
                if (found) setGuestName(found.name);
              }}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
            >
              <option value="">Walk-in guest</option>
              {crmProfiles.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.tier})
                </option>
              ))}
            </select>
          </div>

          {selectedCrm && selectedCrm.allergies.length > 0 && (
            <div className="p-3 rounded-lg bg-white border border-[#FF5A52]/40 text-xs text-[#FF5A52] flex items-center gap-2">
              <AlertTriangle size={16} strokeWidth={1.5} />
              <span>Allergy note: {selectedCrm.allergies.join(', ')}</span>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Guest name or label</label>
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
              placeholder="Walk-in party of 4"
            />
          </div>

          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Assign waiter</label>
            <select
              value={waiterId}
              onChange={(e) => setWaiterId(e.target.value)}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
            >
              {waiters.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isActive ? '' : '(Off duty)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Table notes</label>
            <input
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
              placeholder="Prefers sparkling water"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 h-9 border border-[#1F1B16]/12 bg-white rounded-lg text-sm font-medium text-[#5E554A]">
              Cancel
            </button>
            <button type="submit" className="flex-1 h-9 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-sm font-medium hover:bg-[#332D25]">
              Seat guests
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
