import React, { useState } from 'react';
import { Plus, Search, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { GuestTier } from '@shared/types';

const TIER_DOT: Record<GuestTier, string> = {
  'VIP Gold': '#AF52DE',
  'Regular':  '#007AFF',
  'New':      '#7B7266',
};

export default function GuestCRM() {
  const { snapshot, upsertGuest } = useRestoClientStore();
  const guests = snapshot?.crmProfiles ?? [];
  const cur = snapshot?.venue.currencySymbol || '$';

  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<GuestTier | 'All'>('All');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    tier: 'New' as GuestTier,
    allergiesText: '',
    preferencesText: '',
    birthday: '',
  });

  const filtered = guests.filter((g) => {
    if (tierFilter !== 'All' && g.tier !== tierFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return g.name.toLowerCase().includes(q) || g.phone.toLowerCase().includes(q);
  });

  async function saveGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    await upsertGuest({
      name: form.name.trim(),
      phone: form.phone.trim(),
      tier: form.tier,
      allergies: form.allergiesText.split(',').map((s) => s.trim()).filter(Boolean),
      preferences: form.preferencesText.split(',').map((s) => s.trim()).filter(Boolean),
      birthday: form.birthday || undefined,
    });
    setForm({ name: '', phone: '', tier: 'New', allergiesText: '', preferencesText: '', birthday: '' });
    setAdding(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-medium text-[#1F1B16]">Guest CRM</h2>
          <p className="text-xs text-[#7B7266]">Allergies sync automatically to kitchen tickets</p>
        </div>
        <button
          onClick={() => setAdding(!adding)}
          className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium"
        >
          <Plus size={14} strokeWidth={1.5} /> Add guest
        </button>
      </div>

      {adding && (
        <form onSubmit={saveGuest} className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Guest name"
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs"
            />
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Phone number"
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.tier}
              onChange={(e) => setForm({ ...form, tier: e.target.value as GuestTier })}
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs"
            >
              <option value="New">New</option>
              <option value="Regular">Regular</option>
              <option value="VIP Gold">VIP Gold</option>
            </select>
            <input
              type="date"
              value={form.birthday}
              onChange={(e) => setForm({ ...form, birthday: e.target.value })}
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs font-mono"
            />
          </div>
          <input
            value={form.allergiesText}
            onChange={(e) => setForm({ ...form, allergiesText: e.target.value })}
            placeholder="Allergies (comma separated)"
            className="w-full h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs"
          />
          <input
            value={form.preferencesText}
            onChange={(e) => setForm({ ...form, preferencesText: e.target.value })}
            placeholder="Preferences (corner table, sparkling water)"
            className="w-full h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs"
          />
          <button type="submit" className="w-full h-9 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium">
            Save guest
          </button>
        </form>
      )}

      <div className="space-y-2">
        <div className="relative">
          <Search size={14} strokeWidth={1.5} className="absolute left-3 top-2.5 text-[#7B7266]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guests"
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#1F1B16]/12 rounded-lg focus:outline-none focus:border-[#007AFF]"
          />
        </div>
        <div className="flex gap-1.5">
          {(['All', 'VIP Gold', 'Regular', 'New'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              className={`h-7 px-3 rounded-lg text-xs font-medium border ${
                tierFilter === t
                  ? 'bg-[#1F1B16] text-[#FDFBF7] border-[#1F1B16]'
                  : 'bg-white text-[#5E554A] border-[#1F1B16]/[0.08]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((g) => (
          <div key={g.id} className="bg-white border border-[#1F1B16]/[0.08] rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1F1B16]/[0.06] flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#1F1B16]">{g.name}</p>
                <p className="text-xs font-mono text-[#7B7266]">{g.phone}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#5E554A]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: TIER_DOT[g.tier] }} />
                <span>{g.tier}</span>
              </span>
            </div>

            <div className="grid grid-cols-3 text-center py-3 border-b border-[#1F1B16]/[0.06] text-xs">
              <div>
                <p className="font-mono tabular font-medium text-[#1F1B16]">{g.totalVisits}</p>
                <p className="text-[#7B7266]">Visits</p>
              </div>
              <div>
                <p className="font-mono tabular font-medium text-[#1F1B16]">{cur}{g.lifetimeSpend.toFixed(2)}</p>
                <p className="text-[#7B7266]">Lifetime</p>
              </div>
              <div>
                <p className="font-mono tabular font-medium text-[#1F1B16]">
                  {cur}{(g.lifetimeSpend / Math.max(1, g.totalVisits)).toFixed(2)}
                </p>
                <p className="text-[#7B7266]">Avg visit</p>
              </div>
            </div>

            {(g.allergies.length > 0 || g.preferences.length > 0 || g.birthday) && (
              <div className="px-4 py-3 space-y-1 text-xs">
                {g.allergies.length > 0 && (
                  <p className="text-[#FF5A52] flex items-center gap-1.5 font-medium">
                    <AlertTriangle size={14} strokeWidth={1.5} /> Allergy: {g.allergies.join(', ')}
                  </p>
                )}
                {g.preferences.length > 0 && (
                  <p className="text-[#5E554A]">Preferences: {g.preferences.join(', ')}</p>
                )}
                {g.birthday && (
                  <p className="text-[#7B7266] font-mono tabular">Birthday: {g.birthday}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
