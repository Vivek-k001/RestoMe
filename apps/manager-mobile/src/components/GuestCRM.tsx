import React, { useState } from 'react';
import { Plus, Search, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { GuestTier } from '@shared/types';

const TIER_BADGE: Record<GuestTier, string> = {
  'VIP Gold': 'bg-[#AF52DE]/15 text-[#AF52DE]',
  'Regular': 'bg-[#007AFF]/15 text-[#007AFF]',
  'New': 'bg-slate-100 text-slate-600',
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
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Guest CRM Intelligence</h2>
          <p className="text-xs text-slate-500">Allergies auto-sync to Biller & Kitchen TV</p>
        </div>
        <button
          onClick={() => setAdding(!adding)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#AF52DE] text-white text-xs font-semibold"
        >
          <Plus size={13} /> Add Guest
        </button>
      </div>

      {adding && (
        <form onSubmit={saveGuest} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Guest Name *"
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            />
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Phone *"
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.tier}
              onChange={(e) => setForm({ ...form, tier: e.target.value as GuestTier })}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            >
              <option value="New">New</option>
              <option value="Regular">Regular</option>
              <option value="VIP Gold">VIP Gold</option>
            </select>
            <input
              type="date"
              value={form.birthday}
              onChange={(e) => setForm({ ...form, birthday: e.target.value })}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
            />
          </div>
          <input
            value={form.allergiesText}
            onChange={(e) => setForm({ ...form, allergiesText: e.target.value })}
            placeholder="Allergies (comma separated, e.g. Peanuts, Shellfish)"
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <input
            value={form.preferencesText}
            onChange={(e) => setForm({ ...form, preferencesText: e.target.value })}
            placeholder="Preferences (e.g. Corner booth, Sparkling water)"
            className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs"
          />
          <button type="submit" className="w-full py-2 rounded-lg bg-[#AF52DE] text-white text-xs font-bold">
            Save Guest Profile
          </button>
        </form>
      )}

      {/* Search & Tier Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guest name or phone..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#007AFF]"
          />
        </div>
        <div className="flex gap-1.5">
          {(['All', 'VIP Gold', 'Regular', 'New'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTierFilter(t)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                tierFilter === t
                  ? 'bg-[#007AFF] text-white border-[#007AFF]'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Guest List */}
      <div className="space-y-2.5">
        {filtered.map((g) => (
          <div key={g.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">{g.name}</p>
                <p className="text-[11px] text-slate-500">{g.phone}</p>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${TIER_BADGE[g.tier]}`}>
                {g.tier}
              </span>
            </div>

            <div className="grid grid-cols-3 text-center py-2.5 border-b border-slate-100 text-xs">
              <div>
                <p className="font-bold text-slate-900">{g.totalVisits}</p>
                <p className="text-[10px] text-slate-400">Visits</p>
              </div>
              <div>
                <p className="font-bold text-slate-900">{cur}{g.lifetimeSpend.toFixed(0)}</p>
                <p className="text-[10px] text-slate-400">Lifetime</p>
              </div>
              <div>
                <p className="font-bold text-slate-900">
                  {cur}{(g.lifetimeSpend / Math.max(1, g.totalVisits)).toFixed(0)}
                </p>
                <p className="text-[10px] text-slate-400">Avg Spend</p>
              </div>
            </div>

            {(g.allergies.length > 0 || g.preferences.length > 0 || g.birthday) && (
              <div className="px-3.5 py-2.5 space-y-1 text-xs">
                {g.allergies.length > 0 && (
                  <p className="text-[#FF5A52] font-bold flex items-center gap-1">
                    <AlertTriangle size={12} /> Allergies: {g.allergies.join(', ')}
                  </p>
                )}
                {g.preferences.length > 0 && (
                  <p className="text-slate-600">Prefs: {g.preferences.join(', ')}</p>
                )}
                {g.birthday && (
                  <p className="text-[#AF52DE] font-medium">Birthday: {g.birthday}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
