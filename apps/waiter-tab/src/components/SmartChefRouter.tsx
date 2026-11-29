import React from 'react';
import { X } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';

interface Props {
  onClose: () => void;
}

export default function SmartChefRouter({ onClose }: Props) {
  const { snapshot } = useRestoClientStore();
  const chefs = (snapshot?.staff ?? []).filter((s) => s.role === 'Chef');

  return (
    <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 shrink-0">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Live Kitchen Chef Load & Availability
        </span>
        <button onClick={onClose} className="p-1 rounded hover:bg-slate-200 text-slate-500">
          <X size={14} />
        </button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {chefs.map((c) => {
          const active = c.activeTickets || 0;
          const badge = !c.isActive
            ? { label: 'Off Duty', cls: 'bg-slate-100 text-slate-500' }
            : active === 0
              ? { label: 'Ready (Idle)', cls: 'bg-[#34C759]/15 text-[#238A3D]' }
              : active <= 2
                ? { label: `Finishing ~${c.estimatedFinishMins}m`, cls: 'bg-[#FF9500]/15 text-[#B86A00]' }
                : { label: `Busy (${active}q · ~${c.estimatedFinishMins}m)`, cls: 'bg-[#FF5A52]/15 text-[#FF5A52]' };

          return (
            <div key={c.id} className="bg-white border border-slate-200 rounded-lg p-2.5">
              <p className="text-xs font-bold text-slate-900">{c.name}</p>
              <p className="text-[11px] text-slate-400">{c.station} Station</p>
              <span className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded ${badge.cls}`}>
                {badge.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
