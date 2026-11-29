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
    <div className="bg-[#FDFBF7] border-b border-[#1F1B16]/[0.08] px-5 py-3 shrink-0">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-mono text-[#7B7266]">Kitchen chef workload</span>
        <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#7B7266] hover:bg-[#EFE9DF]">
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
        {chefs.map((c) => {
          const active = c.activeTickets || 0;
          const dotColor = !c.isActive ? '#7B7266' : active === 0 ? '#34C759' : active <= 2 ? '#FF9500' : '#FF5A52';
          const statusText = !c.isActive
            ? 'Off duty'
            : active === 0
              ? 'Ready'
              : `${active} active · ~${c.estimatedFinishMins}m`;

          return (
            <div key={c.id} className="bg-white border border-[#1F1B16]/[0.08] rounded-lg p-3">
              <p className="text-xs font-medium text-[#1F1B16]">{c.name}</p>
              <p className="text-[11px] text-[#7B7266]">{c.station}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-mono tabular text-[#5E554A]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
                <span>{statusText}</span>
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
