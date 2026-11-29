import React, { useState } from 'react';
import {
  LogIn, LogOut, Clock, CheckSquare, Square,
  ShieldCheck, CreditCard, ChefHat, Utensils, type LucideIcon,
} from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { StaffRole } from '@shared/types';

function formatTime(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function calcHours(inTime?: string, outTime?: string, acc = 0): string {
  if (!inTime) return `${acc.toFixed(1)}h`;
  const end = outTime ? new Date(outTime) : new Date();
  const curHrs = (end.getTime() - new Date(inTime).getTime()) / 3600000;
  return `${(acc + Math.max(0, curHrs)).toFixed(1)}h`;
}

const ROLE_META: Record<StaffRole, { Icon: LucideIcon; bg: string; text: string; border: string; dot: string }> = {
  Manager: { Icon: ShieldCheck, bg: 'bg-[#AF52DE]/12', text: 'text-[#8635B2]', border: 'border-[#AF52DE]/25', dot: '#AF52DE' },
  Cashier: { Icon: CreditCard,  bg: 'bg-[#34C759]/12', text: 'text-[#1D7E36]', border: 'border-[#34C759]/25', dot: '#34C759' },
  Chef:    { Icon: ChefHat,     bg: 'bg-[#FF9500]/12', text: 'text-[#B86A00]', border: 'border-[#FF9500]/25', dot: '#FF9500' },
  Waiter:  { Icon: Utensils,    bg: 'bg-[#007AFF]/12', text: 'text-[#005FCC]', border: 'border-[#007AFF]/25', dot: '#007AFF' },
};

const STATION_DOT: Record<string, string> = {
  Grill: '#FF5A52', Saute: '#FF9500', Fry: '#D9A700', Bar: '#30B0C7', Pastry: '#AF52DE',
};

export default function StaffCheckIn() {
  const { snapshot, checkInStaff, checkOutStaff, updateChecklist } = useRestoClientStore();
  const [roleFilter, setRoleFilter] = useState<StaffRole | 'All'>('All');

  const staff = snapshot?.staff ?? [];
  const checklist = snapshot?.checklist;
  const cur = snapshot?.venue.currencySymbol || '$';

  const onDutyCount = staff.filter((s) => s.isActive).length;
  const filteredStaff = roleFilter === 'All' ? staff : staff.filter((s) => s.role === roleFilter);

  return (
    <div className="space-y-6">
      {checklist && (
        <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#1F1B16]">Opening shift record</h2>
              <p className="text-xs text-[#7B7266] mt-0.5 font-mono tabular">
                {onDutyCount} of {staff.length} staff clocked in
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#5E554A]">
              <span className="font-medium">Cash till float ({cur})</span>
              <input
                type="number"
                value={checklist.cashFloatAmount}
                onChange={(e) => updateChecklist({ cashFloatAmount: Number(e.target.value) })}
                className="w-24 h-8 border border-[#1F1B16]/12 rounded-lg px-2.5 font-mono tabular text-[#1F1B16]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {([
              { key: 'cashTillVerified', label: 'Cash drawer float verified' },
              { key: 'kitchenPrepReady', label: 'Kitchen prep & line checked' },
              { key: 'floorSanitized',   label: 'Dining floor & tables ready' },
            ] as const).map(({ key, label }) => {
              const checked = checklist[key];
              return (
                <button
                  key={key}
                  onClick={() => updateChecklist({ [key]: !checked })}
                  className={`h-10 px-3 rounded-lg border flex items-center gap-2.5 text-left text-xs font-semibold transition-colors duration-150 ${
                    checked
                      ? 'border-[#34C759]/50 bg-[#F7F4EE] text-[#1F1B16]'
                      : 'border-[#1F1B16]/[0.08] bg-white text-[#5E554A]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare size={16} strokeWidth={1.75} className="text-[#16A34A]" />
                  ) : (
                    <Square size={16} strokeWidth={1.75} className="text-[#7B7266]" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1F1B16]/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1F1B16]">Staff roster</h3>
            <p className="text-xs text-[#7B7266]">Syncs to kitchen and waiter devices</p>
          </div>

          {/* Role Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Manager', 'Cashier', 'Chef', 'Waiter'] as const).map((r) => {
              const active = roleFilter === r;
              const meta = r !== 'All' ? ROLE_META[r] : null;
              return (
                <button
                  key={r}
                  onClick={() => setRoleFilter(r)}
                  className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors duration-150 ${
                    active
                      ? 'bg-[#1F1B16] text-[#FDFBF7] border-[#1F1B16]'
                      : 'bg-[#F7F4EE] text-[#5E554A] border-[#1F1B16]/[0.08] hover:text-[#1F1B16]'
                  }`}
                >
                  {meta && !active && (
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.dot }} />
                  )}
                  <span>{r}</span>
                </button>
              );
            })}
          </div>
        </div>

        <table className="w-full text-sm">
          <thead className="bg-[#F7F4EE] border-b border-[#1F1B16]/[0.08]">
            <tr>
              <th className="text-left px-5 py-3 text-xs font-semibold text-[#5E554A]">Name</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-[#5E554A]">Position</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-[#5E554A]">Clock-in</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-[#5E554A]">Hours</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-[#5E554A]">Status</th>
              <th className="px-5 py-3 text-right text-xs font-semibold text-[#5E554A]">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F1B16]/[0.06]">
            {filteredStaff.map((m) => {
              const meta = ROLE_META[m.role] || ROLE_META.Waiter;
              const RoleIcon = meta.Icon;
              const stDot = m.station && m.station !== 'None' ? STATION_DOT[m.station] : null;

              return (
                <tr key={m.id} className="h-12 hover:bg-[#F7F4EE]/60 transition-colors duration-150">
                  <td className="px-5 font-semibold text-[#1F1B16]">{m.name}</td>
                  <td className="px-4">
                    <div className="inline-flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        <RoleIcon size={14} strokeWidth={1.75} />
                        <span>{m.role}</span>
                      </span>
                      {m.station && m.station !== 'None' && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#F7F4EE] border border-[#1F1B16]/[0.08] text-xs font-medium text-[#5E554A]">
                          {stDot && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: stDot }} />}
                          <span>{m.station}</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 font-mono tabular text-xs text-[#5E554A]">{formatTime(m.checkInTime)}</td>
                  <td className="px-4 font-mono tabular text-xs text-[#5E554A]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={14} strokeWidth={1.5} className="text-[#7B7266]" />
                      {calcHours(m.checkInTime, m.checkOutTime, m.totalHoursToday)}
                    </span>
                  </td>
                  <td className="px-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E554A]">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: m.isActive ? '#34C759' : '#7B7266' }}
                      />
                      {m.isActive ? 'On duty' : 'Off duty'}
                    </span>
                  </td>
                  <td className="px-5 text-right">
                    {!m.isActive ? (
                      <button
                        onClick={() => checkInStaff(m.id)}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs bg-[#1F1B16] text-[#FDFBF7] rounded-lg font-semibold hover:bg-[#332D25]"
                      >
                        <LogIn size={14} strokeWidth={1.75} /> Clock in
                      </button>
                    ) : (
                      <button
                        onClick={() => checkOutStaff(m.id)}
                        className="h-8 inline-flex items-center gap-1.5 px-3 text-xs border border-[#1F1B16]/12 bg-white text-[#5E554A] rounded-lg font-semibold hover:text-[#1F1B16]"
                      >
                        <LogOut size={14} strokeWidth={1.75} /> Clock out
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
