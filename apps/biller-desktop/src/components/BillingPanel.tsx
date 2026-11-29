import React, { useEffect, useRef, useState } from 'react';
import { Printer, CreditCard, Banknote, QrCode, Building2, AlertTriangle, Users, CheckCircle2, RotateCcw } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { PaymentMethod, Order } from '@shared/types';
import ThermalReceiptModal from './ThermalReceiptModal';
import clsx from 'clsx';

interface Props {
  initialOrderId: string | null;
  onClearInitial: () => void;
}

export default function BillingPanel({ initialOrderId, onClearInitial }: Props) {
  const { snapshot, settleOrder } = useRestoClientStore();
  const orders = snapshot?.orders ?? [];
  const venue = snapshot?.venue;
  const cur = venue?.currencySymbol || '$';

  const openOrders = orders.filter((o) => !o.payment || o.payment.status !== 'paid');
  const recentPaid = orders.filter((o) => o.payment?.status === 'paid').slice(-6).reverse();

  const [selOrderId, setSelOrderId] = useState<string | null>(initialOrderId);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [splitMode, setSplitMode] = useState<'full' | 'equal' | 'itemized'>('full');
  const [splitCount, setSplitCount] = useState<number>(2);
  const [checkedItemIds, setCheckedItemIds] = useState<string[]>([]);
  const [roomNumber, setRoomNumber] = useState('');
  const [discount, setDiscount] = useState(0);
  const [tip, setTip] = useState(0);
  const [showReceipt, setShowReceipt] = useState(false);

  // Digital Signature Canvas for Hotel Room Charge
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>('');

  useEffect(() => {
    if (initialOrderId) {
      setSelOrderId(initialOrderId);
      onClearInitial();
    }
  }, [initialOrderId, onClearInitial]);

  const activeOrder: Order | null =
    openOrders.find((o) => o.id === selOrderId) ?? openOrders[0] ?? null;

  const subtotal = activeOrder?.subtotal ?? 0;
  const tax = activeOrder?.tax ?? 0;
  const svc = activeOrder?.serviceCharge ?? 0;
  const grandTotal = Math.max(0, +(subtotal + tax + svc - discount + tip).toFixed(2));

  const itemizedSubtotal = activeOrder
    ? activeOrder.items.filter((i) => checkedItemIds.includes(i.id)).reduce((s, i) => s + i.qty * i.price, 0)
    : 0;
  const itemizedShare = activeOrder && subtotal > 0
    ? +((itemizedSubtotal / subtotal) * grandTotal).toFixed(2)
    : 0;

  function fmt(n: number) {
    return `${cur}${n.toFixed(2)}`;
  }

  function startSign(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    setIsDrawing(true);
  }

  function drawSign(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  }

  function endSign() {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (sigCanvasRef.current) {
      setSignatureDataUrl(sigCanvasRef.current.toDataURL());
    }
  }

  function clearSign() {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    setSignatureDataUrl('');
  }

  async function handleSettle() {
    if (!activeOrder) return;
    await settleOrder(activeOrder.id, {
      method: payMethod,
      splitMode,
      splitCount: splitMode === 'equal' ? splitCount : 1,
      roomNumber: payMethod === 'room_charge' ? roomNumber : undefined,
      signatureDataUrl: payMethod === 'room_charge' ? signatureDataUrl : undefined,
      discount,
      tip,
    });
    setSelOrderId(null);
    setDiscount(0);
    setTip(0);
    setRoomNumber('');
    setSignatureDataUrl('');
    setCheckedItemIds([]);
  }

  return (
    <div className="flex gap-5 h-full">
      {/* Left Sidebar: Active Tables & Seated Owners */}
      <div className="w-72 shrink-0 flex flex-col gap-4">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
            Active Table Bills ({openOrders.length})
          </h3>
          <div className="space-y-2">
            {openOrders.length === 0 && (
              <p className="text-xs text-slate-400 bg-white border border-slate-200 rounded-lg p-4 text-center">
                No active running bills
              </p>
            )}
            {openOrders.map((o) => {
              const isSelected = activeOrder?.id === o.id;
              return (
                <button
                  key={o.id}
                  onClick={() => {
                    setSelOrderId(o.id);
                    setCheckedItemIds([]);
                  }}
                  className={clsx(
                    'w-full text-left p-3 rounded-xl border transition-colors',
                    isSelected
                      ? 'border-[#007AFF] bg-[#007AFF]/5'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{o.tableNumber}</span>
                    <span className="text-sm font-bold text-[#007AFF]">{fmt(o.total)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs font-medium text-slate-700 truncate">
                      {o.guestName || 'Walk-in Guest'}
                    </span>
                    {o.guestTier === 'VIP Gold' && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#AF52DE]/15 text-[#AF52DE]">
                        VIP
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Waiter: {o.waiterName} · {o.items.length} item(s)
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recently Settled */}
        {recentPaid.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Recently Paid
            </h3>
            <div className="space-y-1.5">
              {recentPaid.map((o) => (
                <div key={o.id} className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-700">{o.tableNumber} · {o.guestName || 'Guest'}</p>
                    <p className="text-[11px] text-slate-400">{o.payment?.method?.toUpperCase()}</p>
                  </div>
                  <span className="font-bold text-[#34C759]">{fmt(o.total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Main Area: Detailed POS Bill & Checkout */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 p-5 flex flex-col overflow-auto">
        {!activeOrder || !venue ? (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
            Select an active table bill on the left to process checkout.
          </div>
        ) : (
          <>
            {/* Bill Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">{activeOrder.tableNumber}</h2>
                  {activeOrder.guestTier === 'VIP Gold' && (
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-[#AF52DE]/15 text-[#AF52DE]">
                      VIP Gold
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Seated Guest: <span className="font-semibold text-slate-800">{activeOrder.guestName || 'Walk-in Guest'}</span> · Waiter: {activeOrder.waiterName}
                </p>
                {activeOrder.allergyWarnings.length > 0 && (
                  <p className="text-xs font-semibold text-[#FF5A52] flex items-center gap-1 mt-1">
                    <AlertTriangle size={12} /> Allergy Flag: {activeOrder.allergyWarnings.join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowReceipt(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer size={14} /> Thermal Preview & Print
                </button>
              </div>
            </div>

            {/* Split Billing Mode */}
            <div className="py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-semibold text-slate-500 mr-1">Billing Mode:</span>
                {(['full', 'equal', 'itemized'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setSplitMode(m)}
                    className={`px-2.5 py-1 rounded-md font-semibold capitalize transition-colors ${
                      splitMode === m
                        ? 'bg-[#007AFF] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {m === 'full' ? 'Full Bill' : m === 'equal' ? 'Split Equally' : 'Itemized Split'}
                  </button>
                ))}
              </div>

              {splitMode === 'equal' && (
                <div className="flex items-center gap-2 text-xs">
                  <Users size={13} className="text-slate-500" />
                  <span className="text-slate-600">Guests:</span>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={splitCount}
                    onChange={(e) => setSplitCount(Math.max(2, Number(e.target.value)))}
                    className="w-14 border border-slate-200 rounded px-2 py-1 text-center font-semibold"
                  />
                  <span className="font-bold text-[#007AFF]">
                    {fmt(grandTotal / splitCount)} / person
                  </span>
                </div>
              )}

              {splitMode === 'itemized' && (
                <span className="text-xs font-bold text-[#007AFF]">
                  Selected Items Share: {fmt(itemizedShare)}
                </span>
              )}
            </div>

            {/* Item Table */}
            <div className="my-3 border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {splitMode === 'itemized' && <th className="w-8 px-2" />}
                    <th className="text-left px-3 py-2 text-xs font-semibold text-slate-500">Item & Notes</th>
                    <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500">Status</th>
                    <th className="text-center px-2 py-2 text-xs font-semibold text-slate-500">Qty</th>
                    <th className="text-right px-3 py-2 text-xs font-semibold text-slate-500">Rate</th>
                    <th className="text-right px-3 py-2 text-xs font-semibold text-slate-500">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeOrder.items.map((item) => {
                    const checked = checkedItemIds.includes(item.id);
                    return (
                      <tr key={item.id} className={checked ? 'bg-[#007AFF]/5' : ''}>
                        {splitMode === 'itemized' && (
                          <td className="px-2 text-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setCheckedItemIds((prev) =>
                                  prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                                )
                              }
                            />
                          </td>
                        )}
                        <td className="px-3 py-2">
                          <p className="font-medium text-slate-800">{item.name}</p>
                          {item.notes && <p className="text-xs text-slate-400 italic">↳ {item.notes}</p>}
                        </td>
                        <td className="px-2 py-2 text-center">
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600 capitalize">
                            {item.status}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-center text-slate-700">{item.qty}</td>
                        <td className="px-3 py-2 text-right text-slate-600">{fmt(item.price)}</td>
                        <td className="px-3 py-2 text-right font-semibold text-slate-900">
                          {fmt(item.qty * item.price)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Summary + Payment Controls */}
            <div className="mt-auto grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
              {/* Totals Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
                <div className="flex justify-between text-slate-600"><span>Tax ({venue.taxRatePercent}%)</span><span>{fmt(tax)}</span></div>
                <div className="flex justify-between text-slate-600"><span>Service Charge ({venue.serviceChargePercent}%)</span><span>{fmt(svc)}</span></div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Discount ({cur})</span>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                    className="w-24 text-right border border-slate-200 bg-white rounded px-2 py-1 text-sm"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Tip ({cur})</span>
                  <input
                    type="number"
                    min={0}
                    value={tip}
                    onChange={(e) => setTip(Math.max(0, Number(e.target.value)))}
                    className="w-24 text-right border border-slate-200 bg-white rounded px-2 py-1 text-sm"
                  />
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between font-bold text-slate-900 text-base">
                  <span>Grand Total</span>
                  <span>{fmt(grandTotal)}</span>
                </div>
              </div>

              {/* Payment Method Box */}
              <div className="flex flex-col justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Select Payment Method
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {([
                      { id: 'cash', label: 'Cash', Icon: Banknote },
                      { id: 'card', label: 'Card', Icon: CreditCard },
                      { id: 'upi', label: 'UPI', Icon: QrCode },
                      { id: 'room_charge', label: 'Hotel Room', Icon: Building2 },
                    ] as const).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        onClick={() => setPayMethod(id)}
                        className={clsx(
                          'flex flex-col items-center gap-1 py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors',
                          payMethod === id
                            ? 'border-[#007AFF] bg-[#007AFF]/10 text-[#007AFF]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        )}
                      >
                        <Icon size={16} />
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Hotel Room Charge + Signature Pad */}
                  {payMethod === 'room_charge' && (
                    <div className="mt-3 p-3 rounded-lg border border-[#30B0C7]/50 bg-[#30B0C7]/5 space-y-2">
                      <input
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        className="w-full border border-slate-200 bg-white rounded px-3 py-1.5 text-sm focus:outline-none focus:border-[#007AFF]"
                        placeholder="Hotel Room # (e.g. Room 304)"
                      />
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                          <span>Guest Folio Signature</span>
                          <button type="button" onClick={clearSign} className="flex items-center gap-1 text-[#007AFF] hover:underline">
                            <RotateCcw size={10} /> Clear
                          </button>
                        </div>
                        <canvas
                          ref={sigCanvasRef}
                          width={320}
                          height={72}
                          onMouseDown={startSign}
                          onMouseMove={drawSign}
                          onMouseUp={endSign}
                          onMouseLeave={endSign}
                          className="w-full h-18 bg-white border border-slate-300 rounded cursor-crosshair"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleSettle}
                  disabled={payMethod === 'room_charge' && !roomNumber.trim()}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg bg-[#34C759] text-white text-sm font-bold hover:bg-[#2DB04C] disabled:opacity-40 transition-colors"
                >
                  <CheckCircle2 size={16} />
                  Settle Bill ({fmt(grandTotal)}) & Free Table
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {showReceipt && activeOrder && venue && (
        <ThermalReceiptModal
          order={activeOrder}
          venue={venue}
          discount={discount}
          tip={tip}
          signatureUrl={signatureDataUrl}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
}
