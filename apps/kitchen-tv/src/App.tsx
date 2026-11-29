import React, { useEffect, useState } from 'react';
import { Tv2, Volume2, VolumeX, Maximize, Ban, ClipboardList, Flame } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { ConnectionPill } from '@shared/ConnectionPill';
import { playOrderChime } from '@shared/sound';
import TicketBoard from './components/TicketBoard';
import Stock86Panel from './components/Stock86Panel';
import LeftoverPanel from './components/LeftoverPanel';

type KTab = 'tickets' | 'stock86' | 'leftovers';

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
    <div className="h-screen flex flex-col bg-[#0F172A] text-slate-100 overflow-hidden">
      {/* Matte Dark TV Header */}
      <header className="bg-[#1E293B] border-b border-slate-700 px-5 h-16 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#FF9500] text-white flex items-center justify-center">
            <Tv2 size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-100 tracking-tight">
                {venue?.restaurantName || 'RestoMe'}
              </h1>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-300">
                Kitchen TV · KDS
              </span>
            </div>
            <p className="text-xs text-slate-400">
              {openOrders.length} active ticket(s) · {activeChefs.length} chef(s) on line
            </p>
          </div>
        </div>

        {/* Live Chef Station Load Bar */}
        <div className="hidden xl:flex items-center gap-2">
          {activeChefs.map((c) => {
            const count = c.activeTickets || 0;
            const dotColor = count === 0 ? 'bg-[#34C759]' : count < 3 ? 'bg-[#FF9500]' : 'bg-[#FF5A52]';
            return (
              <div
                key={c.id}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0F172A] border border-slate-700 text-xs"
              >
                <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                <span className="font-semibold text-slate-200">{c.name}</span>
                <span className="text-slate-400">({c.station})</span>
                <span className="font-bold text-slate-100">{count}</span>
              </div>
            );
          })}
        </div>

        {/* Navigation & TV Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#0F172A] p-1 rounded-lg border border-slate-700">
            <button
              onClick={() => setTab('tickets')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                tab === 'tickets' ? 'bg-[#007AFF] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Flame size={14} /> Kitchen Orders
            </button>
            <button
              onClick={() => setTab('stock86')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                tab === 'stock86' ? 'bg-[#007AFF] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Ban size={14} /> Out of Stock
              {outOfStockCount > 0 && (
                <span className="px-1.5 rounded-full text-[10px] bg-[#FF5A52] text-white font-bold">
                  {outOfStockCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setTab('leftovers')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                tab === 'leftovers' ? 'bg-[#007AFF] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ClipboardList size={14} /> Leftovers & Stock
            </button>
          </div>

          <button
            onClick={() => setMuted(!muted)}
            className={`p-2 rounded-lg border text-xs ${
              muted
                ? 'bg-[#FF5A52]/10 border-[#FF5A52]/40 text-[#FF5A52]'
                : 'bg-[#0F172A] border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
            title={muted ? 'Unmute Kitchen Chime' : 'Mute Kitchen Chime'}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-lg border bg-[#0F172A] border-slate-700 text-slate-300 hover:border-slate-500"
            title="Toggle TV Fullscreen"
          >
            <Maximize size={16} />
          </button>

          <ConnectionPill role="kitchen-tv" dark />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-5">
        {loading && !snapshot ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Connecting to RestoMe Kitchen Feed...
          </div>
        ) : (
          <>
            {tab === 'tickets' && <TicketBoard />}
            {tab === 'stock86' && <Stock86Panel />}
            {tab === 'leftovers' && <LeftoverPanel />}
          </>
        )}
      </main>
    </div>
  );
}
