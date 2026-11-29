import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX, Maximize, Ban, ClipboardList, Flame } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { playOrderChime } from '@shared/sound';
import TicketBoard from './components/TicketBoard';
import Stock86Panel from './components/Stock86Panel';
import LeftoverPanel from './components/LeftoverPanel';

type KTab = 'tickets' | 'stock' | 'leftovers';

const STATION_COLOR: Record<string, string> = {
  Grill:  '#FF5A52',
  Saute:  '#FF9500',
  Fry:    '#FFCC00',
  Bar:    '#30B0C7',
  Pastry: '#AF52DE',
};

export default function App() {
  const { snapshot, loading, initConnection } = useRestoClientStore();
  const [tab, setTab] = useState<KTab>('tickets');
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    initConnection('kitchen-tv', () => {
      if (!muted) playOrderChime();
    });
  }, [initConnection, muted]);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  const venue = snapshot?.venue;
  const openOrders = (snapshot?.orders ?? []).filter((o) => !o.payment || o.payment.status !== 'paid');
  const activeChefs = (snapshot?.staff ?? []).filter((s) => s.role === 'Chef' && s.isActive);
  const outOfStockCount = (snapshot?.menuItems ?? []).filter((m) => !m.isAvailable).length;

  return (
    <div className="h-screen flex flex-col bg-[#161513] text-[#EFE9DE] overflow-hidden">
      {/* Header */}
      <header className="bg-[#12110F] border-b border-[#EFE9DE]/10 px-6 h-16 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#FF9500] text-[#12110F] flex items-center justify-center font-display text-xl leading-none">
            R
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-[#EFE9DE]">
                {venue?.restaurantName || 'RestoMe'}
              </h1>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#262421] text-[#FF9500]">
                Kitchen TV
              </span>
            </div>
            <p className="text-xs font-mono tabular text-[#AAA398]">
              {openOrders.length} active · {activeChefs.length} chefs on line
            </p>
          </div>
        </div>

        {/* Color-Coded Chef Station Workload */}
        <div className="hidden xl:flex items-center gap-2">
          {activeChefs.map((c) => {
            const count = c.activeTickets || 0;
            const stColor = STATION_COLOR[c.station || 'Grill'] || '#007AFF';
            return (
              <div
                key={c.id}
                className="h-9 flex items-center gap-2 px-3 rounded-lg bg-[#1C1A18] border border-[#EFE9DE]/10 text-xs"
              >
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: stColor }} />
                <span className="font-semibold text-[#EFE9DE]">{c.name.replace('Chef ', '')}</span>
                <span className="font-semibold" style={{ color: stColor }}>{c.station}</span>
                <span
                  className="px-1.5 py-0.5 rounded font-mono tabular font-semibold text-[#12110F]"
                  style={{ backgroundColor: count === 0 ? '#34C759' : count < 3 ? '#FFCC00' : '#FF5A52' }}
                >
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        {/* Navigation & TV Controls */}
        <div className="flex items-center gap-2">
          <nav className="flex items-center gap-1 bg-[#1C1A18] p-1 rounded-lg border border-[#EFE9DE]/10">
            {([
              { id: 'tickets',   label: 'Kitchen orders',    Icon: Flame },
              { id: 'stock',     label: 'Out of stock',      Icon: Ban, count: outOfStockCount },
              { id: 'leftovers', label: 'Leftovers & stock', Icon: ClipboardList },
            ] as const).map(({ id, label, Icon, ...rest }) => {
              const active = tab === id;
              const count = 'count' in rest ? rest.count : undefined;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`h-8 flex items-center gap-2 px-3 rounded-md text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? 'bg-[#007AFF] text-white'
                      : 'text-[#AAA398] hover:text-[#EFE9DE]'
                  }`}
                >
                  <Icon size={16} strokeWidth={1.75} />
                  <span>{label}</span>
                  {count !== undefined && count > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full font-mono tabular text-[11px] bg-[#FF5A52] text-white">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            onClick={() => setMuted(!muted)}
            className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors duration-150 ${
              muted
                ? 'bg-[#FF5A52]/20 border-[#FF5A52] text-[#FF5A52]'
                : 'bg-[#1C1A18] border-[#EFE9DE]/10 text-[#EFE9DE]'
            }`}
            title={muted ? 'Unmute chime' : 'Mute chime'}
          >
            {muted ? <VolumeX size={16} strokeWidth={1.75} /> : <Volume2 size={16} strokeWidth={1.75} />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="h-8 w-8 rounded-lg border bg-[#1C1A18] border-[#EFE9DE]/10 text-[#EFE9DE] flex items-center justify-center"
            title="Fullscreen"
          >
            <Maximize size={16} strokeWidth={1.75} />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-auto p-6">
        <div className="max-w-[1600px] mx-auto">
          {loading && !snapshot ? (
            <div className="h-64 flex items-center justify-center text-[#AAA398] text-sm font-semibold">
              Connecting to kitchen feed
            </div>
          ) : (
            <>
              {tab === 'tickets' && <TicketBoard />}
              {tab === 'stock' && <Stock86Panel />}
              {tab === 'leftovers' && <LeftoverPanel />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
