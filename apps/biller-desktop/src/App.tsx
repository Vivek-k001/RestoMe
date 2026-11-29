import React, { useEffect, useState } from 'react';
import { LayoutGrid, Receipt, ClipboardCheck, Settings, PhoneCall, RefreshCw } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable } from '@shared/types';
import FloorMap from './components/FloorMap';
import BillingPanel from './components/BillingPanel';
import StaffCheckIn from './components/StaffCheckIn';
import ReservationModal from './components/ReservationModal';
import SeatGuestModal from './components/SeatGuestModal';
import VenueSettingsModal from './components/VenueSettingsModal';

type Tab = 'floor' | 'billing' | 'checkin';

const FLOOR_STATUS_LIST = [
  { key: 'available',    label: 'Available',      color: '#34C759' },
  { key: 'occupied',     label: 'Seated',         color: '#007AFF' },
  { key: 'billed',       label: 'Waiting to pay', color: '#FFCC00' },
  { key: 'awaiting_bus', label: 'Needs cleaning', color: '#FF5A52' },
  { key: 'reserved',     label: 'Reserved',       color: '#AF52DE' },
] as const;

export default function App() {
  const { snapshot, loading, error, initConnection, refreshState } = useRestoClientStore();
  const [tab, setTab] = useState<Tab>('floor');
  const [reservingTable, setReservingTable] = useState<RestaurantTable | null | undefined>(undefined);
  const [seatingTable, setSeatingTable] = useState<RestaurantTable | null>(null);
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    initConnection('biller-desktop');
  }, [initConnection]);

  if (loading && !snapshot) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F7F4EE] text-[#5E554A] gap-3">
        <RefreshCw size={16} strokeWidth={1.5} className="text-[#7B7266]" />
        <p className="text-sm font-medium">Connecting to server</p>
        {error && <p className="text-xs text-[#FF5A52]">{error}</p>}
      </div>
    );
  }

  const venue = snapshot?.venue;
  const tables = (snapshot?.tables ?? []).filter(
    (t) => !(snapshot?.tables ?? []).some((p) => p.mergedWith?.includes(t.id))
  );
  const activeStaffCount = snapshot?.staff.filter((s) => s.isActive).length ?? 0;
  const openBillsCount = snapshot?.orders.filter((o) => !o.payment || o.payment.status !== 'paid').length ?? 0;

  const pageTitle =
    tab === 'floor'
      ? 'Floor & bookings'
      : tab === 'billing'
        ? 'POS billing'
        : 'Morning check-in';

  return (
    <div className="flex h-screen bg-[#F7F4EE] text-[#1F1B16] overflow-hidden">
      {/* Left Sidebar (256px) */}
      <aside className="w-64 shrink-0 bg-[#FDFBF7] border-r border-[#1F1B16]/[0.08] flex flex-col p-4">
        {/* Brand Row */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#1F1B16]/[0.08]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-5 h-5 rounded-full border-2 border-[#1F1B16] flex items-center justify-center shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#1F1B16]" />
            </span>
            <span className="text-base font-bold text-[#1F1B16] truncate">
              {venue?.restaurantName || 'RestoMe'}
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#7B7266] shrink-0">POS</span>
        </div>

        {/* Primary Host Quick Action */}
        <button
          onClick={() => setReservingTable(null)}
          className="mt-4 h-9 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#332D25] active:scale-[0.98] transition-[background-color,transform] duration-150 ease-unslop"
        >
          <PhoneCall size={16} strokeWidth={1.5} />
          <span>Phone booking</span>
        </button>

        {/* Operations Navigation */}
        <div className="mt-6">
          <p className="px-3 mb-2 text-xs font-mono text-[#7B7266]">Operations</p>
          <nav className="space-y-1">
            {([
              { id: 'floor',   label: 'Floor & bookings', Icon: LayoutGrid },
              { id: 'billing', label: 'POS billing',      Icon: Receipt, count: openBillsCount },
              { id: 'checkin', label: 'Morning check-in', Icon: ClipboardCheck, count: activeStaffCount },
            ] as const).map(({ id, label, Icon, ...rest }) => {
              const active = tab === id;
              const count = 'count' in rest ? rest.count : undefined;
              return (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`w-full h-9 px-3 rounded-lg flex items-center justify-between text-sm transition-colors duration-150 ${
                    active
                      ? 'bg-white text-[#1F1B16] font-medium border border-[#1F1B16]/[0.08] shadow-[0_1px_2px_rgba(31,27,22,0.05)]'
                      : 'text-[#5E554A] hover:text-[#1F1B16] hover:bg-[#EFE9DF]/60'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="w-4 flex items-center justify-center shrink-0">
                      <Icon size={16} strokeWidth={1.5} className={active ? 'text-[#1F1B16]' : 'text-[#7B7266]'} />
                    </span>
                    <span className="truncate">{label}</span>
                  </span>
                  {count !== undefined && (
                    <span className="text-xs font-mono tabular text-[#7B7266]">{count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Floor Status Legend / Live Counts */}
        <div className="mt-6">
          <p className="px-3 mb-2 text-xs font-mono text-[#7B7266]">Floor status</p>
          <div className="space-y-0.5">
            {FLOOR_STATUS_LIST.map((st) => {
              const count = tables.filter((t) => t.status === st.key).length;
              return (
                <div
                  key={st.key}
                  className="h-8 px-3 flex items-center justify-between text-[13px] text-[#5E554A]"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-4 flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: st.color }} />
                    </span>
                    <span>{st.label}</span>
                  </span>
                  <span className="text-xs font-mono tabular text-[#7B7266]">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="mt-auto pt-4 border-t border-[#1F1B16]/[0.08]">
          <button
            onClick={() => setShowVenueModal(true)}
            className="w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-sm text-[#5E554A] hover:text-[#1F1B16] hover:bg-[#EFE9DF]/60 transition-colors duration-150"
          >
            <span className="w-4 flex items-center justify-center">
              <Settings size={16} strokeWidth={1.5} className="text-[#7B7266]" />
            </span>
            <span>Venue settings</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Page Title Bar */}
        <header className="h-16 px-8 border-b border-[#1F1B16]/[0.08] bg-[#FDFBF7]/70 flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F1B16]">{pageTitle}</h1>
            <span className="text-sm text-[#7B7266]">
              {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </span>
          </div>
          {error && (
            <div className="flex items-center gap-3 text-xs text-[#FF5A52]">
              <span>{error}</span>
              <button onClick={() => refreshState()} className="underline font-medium">Retry</button>
            </div>
          )}
        </header>

        <main className="flex-1 overflow-auto p-6 lg:p-8">
          <div className="max-w-[1440px] mx-auto h-full">
            {tab === 'floor' && (
              <FloorMap
                onReserve={(tbl) => setReservingTable(tbl)}
                onSeatWalkIn={(tbl) => setSeatingTable(tbl)}
                onOpenBill={(orderId) => {
                  setSelectedOrderId(orderId);
                  setTab('billing');
                }}
              />
            )}
            {tab === 'billing' && (
              <BillingPanel
                initialOrderId={selectedOrderId}
                onClearInitial={() => setSelectedOrderId(null)}
              />
            )}
            {tab === 'checkin' && <StaffCheckIn />}
          </div>
        </main>
      </div>

      {reservingTable !== undefined && (
        <ReservationModal
          initialTable={reservingTable}
          onClose={() => setReservingTable(undefined)}
        />
      )}

      {seatingTable && (
        <SeatGuestModal
          table={seatingTable}
          onClose={() => setSeatingTable(null)}
        />
      )}

      {showVenueModal && (
        <VenueSettingsModal onClose={() => setShowVenueModal(false)} />
      )}
    </div>
  );
}
