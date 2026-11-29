import React, { useState, useMemo } from 'react';
import { X, Users, Merge, Check, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable } from '@shared/types';

interface Props {
  initialTable: RestaurantTable | null;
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

  const exactFitTables = useMemo(
    () => availableTables.filter((t) => t.capacity >= partySize),
    [availableTables, partySize]
  );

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
    <div className="fixed inset-0 bg-[#1F1B16]/40 flex items-center justify-center z-50 p-4">
      <div className="bg-[#FDFBF7] rounded-2xl border border-[#1F1B16]/[0.08] shadow-[0_8px_24px_rgba(31,27,22,0.10)] w-full max-w-lg p-6">
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-lg font-medium text-[#1F1B16]">Phone reservation</h2>
            <p className="text-xs text-[#7B7266] mt-0.5">Match table capacity and attach guest preferences</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7B7266] hover:bg-[#EFE9DF]">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Guest name</label>
              <input
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
                placeholder="David Chen"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Phone number</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-mono focus:outline-none focus:border-[#007AFF]"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {matchedGuest && (
            <div className="p-3 rounded-xl bg-white border border-[#AF52DE]/30 text-xs flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-[#1F1B16]">
                  Returning guest: {matchedGuest.name} ({matchedGuest.tier}, {matchedGuest.totalVisits} visits)
                </p>
                {matchedGuest.preferences.length > 0 && (
                  <p className="text-[#5E554A] mt-0.5">Preferences: {matchedGuest.preferences.join(', ')}</p>
                )}
                {matchedGuest.allergies.length > 0 && (
                  <p className="text-[#FF5A52] mt-0.5 flex items-center gap-1">
                    <AlertTriangle size={14} strokeWidth={1.5} /> Allergies: {matchedGuest.allergies.join(', ')}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setGuestName(matchedGuest.name);
                  setPhone(matchedGuest.phone);
                }}
                className="h-7 px-2.5 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium shrink-0"
              >
                Use profile
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Seats needed</label>
              <input
                required
                type="number"
                min={1}
                max={30}
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-mono tabular focus:outline-none focus:border-[#007AFF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Date</label>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-mono focus:outline-none focus:border-[#007AFF]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5E554A] mb-1">Time</label>
              <input
                required
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full h-9 bg-white border border-[#1F1B16]/12 rounded-lg px-3 text-sm font-mono focus:outline-none focus:border-[#007AFF]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#5E554A] mb-2">
              Matching table ({exactFitTables.length} available for {partySize} guests)
            </label>

            {exactFitTables.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 max-h-32 overflow-auto">
                {exactFitTables.map((t) => {
                  const sel = (selectedTableId || exactFitTables[0]?.id) === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTableId(t.id)}
                      className={`p-2.5 rounded-lg border text-left text-xs transition-colors duration-150 ${
                        sel
                          ? 'border-[#007AFF] bg-white text-[#1F1B16] font-medium'
                          : 'border-[#1F1B16]/10 bg-white text-[#5E554A] hover:border-[#1F1B16]/25'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{t.number}</span>
                        {sel && <Check size={14} strokeWidth={1.5} className="text-[#007AFF]" />}
                      </div>
                      <p className="text-[11px] font-mono text-[#7B7266] flex items-center gap-1 mt-0.5">
                        <Users size={12} strokeWidth={1.5} /> {t.capacity}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : mergeSuggestion ? (
              <div className="p-3 rounded-xl bg-white border border-[#FF9500]/40 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-medium text-[#1F1B16]">No single {partySize}-seat table open</p>
                  <p className="text-[#5E554A] mt-0.5">
                    Combine {mergeSuggestion.tables.map((t) => t.number).join(' + ')} ({mergeSuggestion.totalCap} seats)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleMergeAndSelect}
                  className="h-8 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  <Merge size={14} strokeWidth={1.5} /> Combine
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#FF5A52] bg-white border border-[#FF5A52]/30 rounded-lg p-3">
                No table capacity available for {partySize} guests
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs text-[#5E554A] mb-1">Booking notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-white border border-[#1F1B16]/12 rounded-lg p-3 text-sm focus:outline-none focus:border-[#007AFF] resize-none h-20"
              placeholder="Birthday cake in fridge, high chair needed"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-9 border border-[#1F1B16]/12 bg-white rounded-lg text-sm font-medium text-[#5E554A] hover:text-[#1F1B16]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!selectedTableId && exactFitTables.length === 0}
              className="flex-1 h-9 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-sm font-medium hover:bg-[#332D25] disabled:opacity-40"
            >
              Confirm booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
