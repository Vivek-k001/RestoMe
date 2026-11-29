import React, { useEffect, useState } from 'react';
import { LayoutGrid, Receipt, ClipboardCheck, Settings, PhoneCall, RefreshCw } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { ConnectionPill } from '@shared/ConnectionPill';
import type { RestaurantTable } from '@shared/types';
import FloorMap from './components/FloorMap';
import BillingPanel from './components/BillingPanel';
import StaffCheckIn from './components/StaffCheckIn';
import ReservationModal from './components/ReservationModal';
import SeatGuestModal from './components/SeatGuestModal';
import VenueSettingsModal from './components/VenueSettingsModal';

type Tab = 'floor' | 'billing' | 'checkin';

export default function App() {
  const { snapshot, loading, error, initConnection, refreshState } = useRestoClientStore();
  const [tab, setTab] = useState<Tab>('floor');
  const [reservingTable, setReservingTable] = useState<RestaurantTable | null | undefined>(undefined); // undefined = closed, null = global phone call
  const [seatingTable, setSeatingTable] = useState<RestaurantTable | null>(null);
  const [showVenueModal, setShowVenueModal] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  useEffect(() => {
    initConnection('biller-desktop');
  }, [initConnection]);

  if (loading && !snapshot) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-slate-600 gap-3">
        <RefreshCw className="animate-spin text-[#007AFF]" size={24} />
        <p className="text-sm font-medium">Connecting to RestoMe Server...</p>
        {error && <p className="text-xs text-[#FF5A52]">{error}</p>}
      </div>
    );
  }

  const venue = snapshot?.venue;
  const activeStaffCount = snapshot?.staff.filter((s) => s.isActive).length ?? 0;
  const openBillsCount = snapshot?.orders.filter((o) => !o.payment || o.payment.status !== 'paid').length ?? 0;

  return (
    <div className="flex flex-col h-screen bg-[#F8FAFC] text-slate-900 overflow-hidden">
      {/* Top Desktop Header */}
      <header className="bg-white border-b border-slate-200 px-5 h-14 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#007AFF] text-white flex items-center justify-center font-bold text-sm">
            R
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 tracking-tight">
                {venue?.restaurantName || 'RestoMe'}
              </h1>
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                Biller Desktop
              </span>
            </div>
          </div>
        </div>

        {/* Center Navigation */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            onClick={() => setTab('floor')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'floor' ? 'bg-white text-[#007AFF] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid size={14} /> Floor & Bookings
          </button>
          <button
            onClick={() => setTab('billing')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'billing' ? 'bg-white text-[#007AFF] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt size={14} /> POS Billing
            {openBillsCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#FF9500]/15 text-[#B86A00] font-bold">
                {openBillsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab('checkin')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'checkin' ? 'bg-white text-[#007AFF] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck size={14} /> Morning Check-In
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-[#34C759]/15 text-[#238A3D] font-bold">
              {activeStaffCount}
            </span>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setReservingTable(null)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#AF52DE] text-white text-xs font-semibold hover:bg-[#9940C7] transition-colors"
          >
            <PhoneCall size={13} /> Phone Call Booking
          </button>
          <button
            onClick={() => setShowVenueModal(true)}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
            title="Venue & Table Settings"
          >
            <Settings size={15} />
          </button>
          <ConnectionPill role="biller-desktop" />
        </div>
      </header>

      {error && (
        <div className="bg-[#FF5A52]/10 border-b border-[#FF5A52]/30 px-5 py-1.5 flex items-center justify-between text-xs text-[#FF5A52]">
          <span>Connection notice: {error}</span>
          <button onClick={() => refreshState()} className="underline font-semibold">Retry</button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-5">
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
      </main>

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
