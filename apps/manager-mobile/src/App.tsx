import React, { useEffect, useState } from 'react';
import { TrendingUp, Package, ClipboardList, Crown, Sliders, RefreshCw, type LucideIcon } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { ConnectionPill } from '@shared/ConnectionPill';
import RevenueProfit from './components/RevenueProfit';
import KitchenStocks from './components/KitchenStocks';
import ProcurementList from './components/ProcurementList';
import GuestCRM from './components/GuestCRM';
import ManagementHub from './components/ManagementHub';

type MTab = 'profit' | 'stocks' | 'procurement' | 'crm' | 'manage';

export default function App() {
  const { snapshot, loading, initConnection } = useRestoClientStore();
  const [tab, setTab] = useState<MTab>('profit');

  useEffect(() => {
    initConnection('manager-mobile');
  }, [initConnection]);

  const lowStockCount = (snapshot?.inventory ?? []).filter(
    (i) => i.currentStock <= i.minReorderPoint
  ).length;

  const venue = snapshot?.venue;

  const NAV: { id: MTab; label: string; Icon: LucideIcon; badge?: number }[] = [
    { id: 'profit', label: 'Profit', Icon: TrendingUp },
    { id: 'stocks', label: 'Stocks', Icon: Package, badge: lowStockCount },
    { id: 'procurement', label: 'Order', Icon: ClipboardList },
    { id: 'crm', label: 'CRM', Icon: Crown },
    { id: 'manage', label: 'Manage', Icon: Sliders },
  ];

  return (
    <div className="min-h-screen bg-slate-200 flex justify-center">
      {/* Mobile Phone Shell */}
      <div className="w-full max-w-md h-screen bg-[#F8FAFC] flex flex-col border-x border-slate-300 overflow-hidden">
        {/* Top Mobile Header */}
        <header className="bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-sm font-bold text-slate-900 leading-tight">
              {venue?.restaurantName || 'RestoMe'}
            </h1>
            <p className="text-[11px] font-medium text-slate-500">Manager Mobile</p>
          </div>
          <ConnectionPill role="manager-mobile" />
        </header>

        {/* Scrollable Body */}
        <main className="flex-1 overflow-auto p-4">
          {loading && !snapshot ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2">
              <RefreshCw className="animate-spin text-[#007AFF]" size={20} />
              <p className="text-xs font-medium">Loading live restaurant feed...</p>
            </div>
          ) : (
            <>
              {tab === 'profit' && <RevenueProfit />}
              {tab === 'stocks' && <KitchenStocks />}
              {tab === 'procurement' && <ProcurementList />}
              {tab === 'crm' && <GuestCRM />}
              {tab === 'manage' && <ManagementHub />}
            </>
          )}
        </main>

        {/* Bottom Tab Bar */}
        <nav className="bg-white border-t border-slate-200 grid grid-cols-5 h-16 shrink-0">
          {NAV.map(({ id, label, Icon, badge }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-[#007AFF]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
                {badge !== undefined && badge > 0 && (
                  <span className="absolute top-1.5 right-3 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5A52] text-white text-[10px] font-bold flex items-center justify-center">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
