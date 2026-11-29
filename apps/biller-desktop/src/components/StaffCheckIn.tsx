import React from 'react';
import { LogIn, LogOut, Clock, CheckSquare, Square } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';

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

const ROLE_COLOR: Record<string, string> = {
  Manager: 'bg-[#AF52DE]/10 text-[#AF52DE]',
  Chef:    'bg-[#FF9500]/10 text-[#B86A00]',
  Waiter:  'bg-[#007AFF]/10 text-[#007AFF]',
  Cashier: 'bg-[#34C759]/10 text-[#238A3D]',
};

export default function StaffCheckIn() {
  const { snapshot, checkInStaff, checkOutStaff, updateChecklist } = useRestoClientStore();
  const staff = snapshot?.staff ?? [];
  const checklist = snapshot?.checklist;
  const cur = snapshot?.venue.currencySymbol || '$';

  const onDutyCount = staff.filter((s) => s.isActive).length;

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Daily Opening Checklist & Cash Float Record */}
      {checklist && (
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Daily Operational Day Record & Checklist</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · {onDutyCount}/{staff.length} staff clocked in
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Opening Cash Till Float ({cur}):</span>
              <input
                type="number"
                value={checklist.cashFloatAmount}
                onChange={(e) => updateChecklist({ cashFloatAmount: Number(e.target.value) })}
                className="w-24 border border-slate-200 rounded px-2.5 py-1 font-semibold text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {([
              { key: 'cashTillVerified', label: 'Cash Drawer & Float Verified' },
              { key: 'kitchenPrepReady', label: 'Kitchen Prep & Equipment Checked' },
              { key: 'floorSanitized', label: 'Dining Floor & Tables Sanitized' },
            ] as const).map(({ key, label }) => {
              const checked = checklist[key];
              return (
                <button
                  key={key}
                  onClick={() => updateChecklist({ [key]: !checked })}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-left text-xs font-semibold transition-colors ${
                    checked
                      ? 'border-[#34C759] bg-[#34C759]/5 text-[#238A3D]'
                      : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  {checked ? <CheckSquare size={16} /> : <Square size={16} />}
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Staff Attendance Roster */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Morning Staff Check-In Roster</h3>
          <span className="text-xs text-slate-500">Syncs live to Kitchen TV & Waiter Tablets</span>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Staff Member</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Position</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Clock-In</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Shift Hours</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
              <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {staff.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-800">{m.name}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded font-semibold ${ROLE_COLOR[m.role] ?? ''}`}>
                    {m.role}{m.station && m.station !== 'None' ? ` · ${m.station}` : ''}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{formatTime(m.checkInTime)}</td>
                <td className="px-4 py-3 text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} /> {calcHours(m.checkInTime, m.checkOutTime, m.totalHoursToday)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                    m.isActive ? 'bg-[#34C759]/10 text-[#238A3D]' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {m.isActive ? 'On Duty' : 'Off Duty'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {!m.isActive ? (
                    <button
                      onClick={() => checkInStaff(m.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs bg-[#007AFF] text-white rounded-lg font-semibold hover:bg-[#0066DD]"
                    >
                      <LogIn size={12} /> Check In
                    </button>
                  ) : (
                    <button
                      onClick={() => checkOutStaff(m.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs border border-slate-200 bg-white text-slate-600 rounded-lg font-semibold hover:bg-slate-50"
                    >
                      <LogOut size={12} /> Check Out
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
