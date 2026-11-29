import React, { useState, useMemo } from 'react';
import { X, Users, Merge, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable } from '@shared/types';

interface Props {
  initialTable: RestaurantTable | null; // null when triggered via Phone Call Booking button
  onClose: () => void;
}

export default function ReservationModal({ initialTable, onClose }: Props) {
  const { snapshot, reserveTable, mergeTables } = useRestoClientStore();
  const today = new Date().toISOString().split('T')[0];

  const tables = snapshot?.tables ?? [];
  const crmProfiles = snapshot?.crmProfiles ?? [];
  const availableTables = tables.filter((t) => t.status === 'available');

  const [partySize, setPartySize] = useState<number>(initialTable ? initialTable.capacity : 10);
  const [selectedTableId, setSelectedTableId] = useState<string>(initialTable?.id || '');
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('19:30');
  const [notes, setNotes] = useState('');

  // CRM auto-lookup as biller types phone or guest name
  const matchedGuest = useMemo(() => {
    const qName = guestName.trim().toLowerCase();
    const qPhone = phone.replace(/\s+/g, '');
    if (!qName && !qPhone) return null;
    return crmProfiles.find(
      (g) =>
        (qPhone.length >= 4 && g.phone.replace(/\s+/g, '').includes(qPhone)) ||
        (qName.length >= 3 && g.name.toLowerCase().includes(qName))
    ) || null;
  }, [guestName, phone, crmProfiles]);

  // Tables that fit partySize directly
  const exactFitTables = useMemo(
    () => availableTables.filter((t) => t.capacity >= partySize),
    [availableTables, partySize]
  );

  // If no single table fits (e.g. 10 people and only 4- and 6-seaters available), compute suggested merge pair
  const mergeSuggestion = useMemo(() => {
    if (exactFitTables.length > 0 || availableTables.length < 2) return null;
    const sorted = [...availableTables].sort((a, b) => b.capacity - a.capacity);
    const chosen: RestaurantTable[] = [];
    let sum = 0;
    for (const t of sorted) {
      chosen.push(t);
      sum += t.capacity;
      if (sum >= partySize) break;
    }
    if (sum < partySize || chosen.length < 2) return null;
    return { tables: chosen, totalCap: sum };
  }, [exactFitTables.length, availableTables, partySize]);

  async function handleMergeAndSelect() {
    if (!mergeSuggestion) return;
    const ids = mergeSuggestion.tables.map((t) => t.id);
    await mergeTables(ids);
    setSelectedTableId(ids[0]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const targetId = selectedTableId || exactFitTables[0]?.id;
    if (!targetId) return;
    await reserveTable(targetId, {
      guestName,
      phone,
      partySize,
      date,
      time,
      notes,
      guestId: matchedGuest?.id,
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Phone Call Seat Booking & Reservation</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Smart capacity matcher + CRM recognition + reservation notes
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-slate-100 text-slate-500">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Guest Name & Phone */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Caller / Guest Name *</label>
              <input
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
                placeholder="Mr. David Chen"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number *</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {/* CRM Recognition Banner */}
          {matchedGuest && (
            <div className="p-3 rounded-lg bg-[#AF52DE]/10 border border-[#AF52DE]/30 text-xs flex items-start justify-between gap-2">
              <div>
                <p className="font-bold text-[#AF52DE]">
                  CRM Match: {matchedGuest.name} ({matchedGuest.tier} · {matchedGuest.totalVisits} visits)
                </p>
                {matchedGuest.preferences.length > 0 && (
                  <p className="text-slate-700 mt-0.5">Prefs: {matchedGuest.preferences.join(', ')}</p>
                )}
                {matchedGuest.allergies.length > 0 && (
                  <p className="text-[#FF5A52] font-bold mt-0.5 flex items-center gap-1">
                    <AlertTriangle size={12} /> Allergies: {matchedGuest.allergies.join(', ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setGuestName(matchedGuest.name);
                  setPhone(matchedGuest.phone);
                }}
                className="px-2 py-1 rounded bg-[#AF52DE] text-white font-semibold shrink-0"
              >
                Use Profile
              </button>
            </div>
          )}

          {/* Party Size, Date, Time */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Seats Needed *</label>
              <input
                required
                type="number"
                min={1}
                max={30}
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-[#007AFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Date *</label>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Time *</label>
              <input
                required
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF]"
              />
            </div>
          </div>

          {/* Seat Matcher */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Select Matching Table ({exactFitTables.length} available for {partySize} guests)
            </label>

            {exactFitTables.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 max-h-32 overflow-auto">
                {exactFitTables.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTableId(t.id)}
                    className={`p-2 rounded-lg border text-left text-xs transition-colors ${
                      (selectedTableId || exactFitTables[0]?.id) === t.id
                        ? 'border-[#AF52DE] bg-[#AF52DE]/10 text-[#AF52DE] font-bold'
                        : 'border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>{t.number}</span>
                      {(selectedTableId || exactFitTables[0]?.id) === t.id && <CheckCircle2 size={12} />}
                    </div>
                    <p className="text-[11px] text-slate-500 font-normal flex items-center gap-1 mt-0.5">
                      <Users size={10} /> {t.capacity} seats · {t.zone}
                    </p>
                  </button>
                ))}
              </div>
            ) : mergeSuggestion ? (
              <div className="p-3 rounded-lg bg-[#FF9500]/10 border border-[#FF9500]/40 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-bold text-[#9A5B00]">No single {partySize}-seat table free</p>
                  <p className="text-slate-700 mt-0.5">
                    Auto-merge{' '}
                    <span className="font-semibold">
                      {mergeSuggestion.tables.map((t) => t.number).join(' + ')}
                    </span>{' '}
                    for {mergeSuggestion.totalCap} seats
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleMergeAndSelect}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF9500] text-white text-xs font-semibold shrink-0"
                >
                  <Merge size={12} /> Merge Now
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#FF5A52] bg-[#FF5A52]/10 rounded-lg p-2.5">
                No available table capacity for {partySize} guests right now.
              </p>
            )}
          </div>

          {/* Booking Comments */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Booking & Extra Comments</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#007AFF] resize-none h-20"
              placeholder="e.g. This has been booked for birthday, bringing outside cake, needs 1 baby high-chair..."
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedTableId && exactFitTables.length === 0}
              className="flex-1 py-2 rounded-lg bg-[#AF52DE] text-white text-sm font-semibold hover:bg-[#9940C7] disabled:opacity-40"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
