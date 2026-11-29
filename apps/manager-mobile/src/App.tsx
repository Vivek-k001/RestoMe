import React, { useEffect, useState } from 'react';
import { TrendingUp, Package, ClipboardList, Crown, Sliders, RefreshCw, type LucideIcon } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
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
    { id: 'profit',      label: 'Profit',  Icon: TrendingUp },
    { id: 'stocks',      label: 'Stocks',  Icon: Package, badge: lowStockCount },
    { id: 'procurement', label: 'Order',   Icon: ClipboardList },
    { id: 'crm',         label: 'CRM',     Icon: Crown },
    { id: 'manage',      label: 'Manage',  Icon: Sliders },
  ];

  return (
    <div className="min-h-screen bg-[#EFE9DF] flex justify-center">
      {/* Mobile Shell */}
      <div className="w-full max-w-md h-screen bg-[#F7F4EE] flex flex-col border-x border-[#1F1B16]/[0.08] overflow-hidden">
        {/* Top Mobile Header */}
        <header className="bg-[#FDFBF7] border-b border-[#1F1B16]/[0.08] px-4 h-14 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-4 h-4 rounded-full border-2 border-[#1F1B16] flex items-center justify-center shrink-0">
              <span className="w-1 h-1 rounded-full bg-[#1F1B16]" />
            </span>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-[#1F1B16] truncate leading-tight">
                {venue?.restaurantName || 'RestoMe'}
              </h1>
              <p className="text-[11px] font-mono text-[#7B7266]">Manager</p>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-auto p-4">
          {loading && !snapshot ? (
            <div className="h-full flex flex-col items-center justify-center text-[#5E554A] gap-2">
              <RefreshCw size={16} strokeWidth={1.5} className="text-[#7B7266]" />
              <p className="text-xs font-medium">Connecting to server</p>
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

        {/* Bottom Navigation */}
        <nav className="bg-[#FDFBF7] border-t border-[#1F1B16]/[0.08] grid grid-cols-5 h-16 shrink-0">
          {NAV.map(({ id, label, Icon, badge }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150 ${
                  active ? 'text-[#1F1B16]' : 'text-[#7B7266] hover:text-[#1F1B16]'
                }`}
              >
                <Icon size={16} strokeWidth={1.5} />
                <span>{label}</span>
                {active && <span className="w-4 h-0.5 rounded-full bg-[#007AFF] mt-0.5" />}
                {badge !== undefined && badge > 0 && (
                  <span className="absolute top-2 right-3 w-2 h-2 rounded-full bg-[#FF5A52]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
