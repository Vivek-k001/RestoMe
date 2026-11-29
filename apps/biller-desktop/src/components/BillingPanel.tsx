import React, { useEffect, useRef, useState } from 'react';
import { Printer, CreditCard, Banknote, QrCode, Building2, AlertTriangle, Users, RotateCcw } from 'lucide-react';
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
  const recentPaid = orders.filter((o) => o.payment?.status === 'paid').slice(-5).reverse();

  const [selOrderId, setSelOrderId] = useState<string | null>(initialOrderId);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [splitMode, setSplitMode] = useState<'full' | 'equal' | 'itemized'>('full');
  const [splitCount, setSplitCount] = useState<number>(2);
  const [checkedItemIds, setCheckedItemIds] = useState<string[]>([]);
  const [roomNumber, setRoomNumber] = useState('');
  const [discount, setDiscount] = useState(0);
  const [tip, setTip] = useState(0);
  const [showReceipt, setShowReceipt] = useState(false);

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
    ctx.strokeStyle = '#1F1B16';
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
    if (sigCanvasRef.current) setSignatureDataUrl(sigCanvasRef.current.toDataURL());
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
    <div className="flex gap-6 h-full">
      {/* Left: Open Table List */}
      <div className="w-72 shrink-0 flex flex-col gap-6">
        <div>
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="text-sm font-medium text-[#5E554A]">Open bills</h3>
            <span className="text-xs font-mono tabular text-[#7B7266]">{openOrders.length}</span>
          </div>
          <div className="space-y-2">
            {openOrders.length === 0 && (
              <p className="text-xs text-[#7B7266] bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4">
                No active bills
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
                    'w-full text-left p-4 rounded-xl border transition-colors duration-150',
                    isSelected
                      ? 'border-[#007AFF] bg-white shadow-[0_1px_2px_rgba(31,27,22,0.05)]'
                      : 'border-[#1F1B16]/[0.08] bg-white hover:border-[#1F1B16]/20'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-[#1F1B16]">{o.tableNumber}</span>
                    <span className="text-sm font-mono tabular font-medium text-[#1F1B16]">{fmt(o.total)}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-[#5E554A] truncate">{o.guestName || 'Walk-in guest'}</span>
                    {o.guestTier === 'VIP Gold' && (
                      <span className="text-xs font-mono text-[#AF52DE]">VIP</span>
                    )}
                  </div>
                  <p className="text-xs text-[#7B7266] mt-0.5 font-mono tabular">
                    {o.waiterName.split(' ')[0]} · {o.items.length} items
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {recentPaid.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-[#5E554A] mb-2">Settled today</h3>
            <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl divide-y divide-[#1F1B16]/[0.06]">
              {recentPaid.map((o) => (
                <div key={o.id} className="px-4 py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[#1F1B16]">{o.tableNumber}</p>
                    <p className="text-[#7B7266]">{o.payment?.method?.replace('_', ' ')}</p>
                  </div>
                  <span className="font-mono tabular text-[#16A34A]">{fmt(o.total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Check Details & Settlement */}
      <div className="flex-1 bg-white rounded-xl border border-[#1F1B16]/[0.08] p-6 flex flex-col overflow-auto">
        {!activeOrder || !venue ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[#7B7266]">
            Select an open bill to inspect items and settle payment
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between pb-4 border-b border-[#1F1B16]/[0.08]">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-medium text-[#1F1B16]">{activeOrder.tableNumber}</h2>
                  {activeOrder.guestTier === 'VIP Gold' && (
                    <span className="text-xs font-mono text-[#AF52DE]">VIP</span>
                  )}
                </div>
                <p className="text-xs text-[#5E554A] mt-0.5">
                  Guest: {activeOrder.guestName || 'Walk-in guest'} · Waiter: {activeOrder.waiterName}
                </p>
                {activeOrder.allergyWarnings.length > 0 && (
                  <p className="text-xs text-[#FF5A52] flex items-center gap-1.5 mt-1">
                    <AlertTriangle size={14} strokeWidth={1.5} /> Allergy: {activeOrder.allergyWarnings.join(', ')}
                  </p>
                )}
              </div>

              <button
                onClick={() => setShowReceipt(true)}
                className="h-9 px-3.5 rounded-lg border border-[#1F1B16]/12 bg-white text-xs font-medium text-[#1F1B16] inline-flex items-center gap-2 hover:bg-[#F7F4EE]"
              >
                <Printer size={16} strokeWidth={1.5} className="text-[#5E554A]" />
                <span>Thermal receipt</span>
              </button>
            </div>

            {/* Split Billing Selector */}
            <div className="py-3 border-b border-[#1F1B16]/[0.06] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#7B7266] mr-1">Split mode</span>
                {(['full', 'equal', 'itemized'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setSplitMode(m)}
                    className={`h-8 px-3 rounded-lg font-medium transition-colors duration-150 ${
                      splitMode === m
                        ? 'bg-[#1F1B16] text-[#FDFBF7]'
                        : 'bg-[#F7F4EE] text-[#5E554A] hover:text-[#1F1B16]'
                    }`}
                  >
                    {m === 'full' ? 'Full bill' : m === 'equal' ? 'Split equally' : 'Itemized'}
                  </button>
                ))}
              </div>

              {splitMode === 'equal' && (
                <div className="flex items-center gap-2 text-xs">
                  <Users size={14} strokeWidth={1.5} className="text-[#7B7266]" />
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={splitCount}
                    onChange={(e) => setSplitCount(Math.max(2, Number(e.target.value)))}
                    className="w-14 h-8 border border-[#1F1B16]/12 rounded-lg px-2 text-center font-mono tabular"
                  />
                  <span className="font-mono tabular text-[#007AFF] font-medium">
                    {fmt(grandTotal / splitCount)} each
                  </span>
                </div>
              )}

              {splitMode === 'itemized' && (
                <span className="text-xs font-mono tabular text-[#007AFF] font-medium">
                  Selected share: {fmt(itemizedShare)}
                </span>
              )}
            </div>

            {/* Item Lines */}
            <div className="my-4 border border-[#1F1B16]/[0.08] rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-[#F7F4EE] border-b border-[#1F1B16]/[0.08]">
                  <tr>
                    {splitMode === 'itemized' && <th className="w-10 px-2" />}
                    <th className="text-left px-4 py-2.5 text-xs font-medium text-[#5E554A]">Dish</th>
                    <th className="text-left px-3 py-2.5 text-xs font-medium text-[#5E554A]">Kitchen</th>
                    <th className="text-right px-3 py-2.5 text-xs font-medium text-[#5E554A]">Qty</th>
                    <th className="text-right px-3 py-2.5 text-xs font-medium text-[#5E554A]">Rate</th>
                    <th className="text-right px-4 py-2.5 text-xs font-medium text-[#5E554A]">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1B16]/[0.06]">
                  {activeOrder.items.map((item) => {
                    const checked = checkedItemIds.includes(item.id);
                    return (
                      <tr key={item.id} className={checked ? 'bg-[#007AFF]/[0.04]' : ''}>
                        {splitMode === 'itemized' && (
                          <td className="px-3 text-center">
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
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#1F1B16]">{item.name}</p>
                          {item.notes && <p className="text-xs text-[#7B7266]">{item.notes}</p>}
                        </td>
                        <td className="px-3 py-3 text-xs text-[#5E554A] capitalize">{item.status}</td>
                        <td className="px-3 py-3 text-right font-mono tabular text-[#5E554A]">{item.qty}</td>
                        <td className="px-3 py-3 text-right font-mono tabular text-[#5E554A]">{fmt(item.price)}</td>
                        <td className="px-4 py-3 text-right font-mono tabular font-medium text-[#1F1B16]">
                          {fmt(item.qty * item.price)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Summary + Settlement */}
            <div className="mt-auto grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              <div className="bg-[#F7F4EE] border border-[#1F1B16]/[0.08] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between text-[#5E554A]">
                  <span>Subtotal</span><span className="font-mono tabular">{fmt(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#5E554A]">
                  <span>Tax ({venue.taxRatePercent}%)</span><span className="font-mono tabular">{fmt(tax)}</span>
                </div>
                <div className="flex justify-between text-[#5E554A]">
                  <span>Service ({venue.serviceChargePercent}%)</span><span className="font-mono tabular">{fmt(svc)}</span>
                </div>
                <div className="flex items-center justify-between text-[#5E554A]">
                  <span>Discount ({cur})</span>
                  <input
                    type="number"
                    min={0}
                    value={discount}
                    onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                    className="w-24 h-8 text-right border border-[#1F1B16]/12 bg-white rounded-lg px-2 text-sm font-mono tabular"
                  />
                </div>
                <div className="flex items-center justify-between text-[#5E554A]">
                  <span>Tip ({cur})</span>
                  <input
                    type="number"
                    min={0}
                    value={tip}
                    onChange={(e) => setTip(Math.max(0, Number(e.target.value)))}
                    className="w-24 h-8 text-right border border-[#1F1B16]/12 bg-white rounded-lg px-2 text-sm font-mono tabular"
                  />
                </div>
                <div className="border-t border-[#1F1B16]/10 pt-2 flex justify-between font-medium text-[#1F1B16] text-base">
                  <span>Total due</span>
                  <span className="font-mono tabular">{fmt(grandTotal)}</span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-[#7B7266] mb-2">Payment method</p>
                  <div className="grid grid-cols-4 gap-2">
                    {([
                      { id: 'cash',        label: 'Cash', Icon: Banknote },
                      { id: 'card',        label: 'Card', Icon: CreditCard },
                      { id: 'upi',         label: 'UPI',  Icon: QrCode },
                      { id: 'room_charge', label: 'Room', Icon: Building2 },
                    ] as const).map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        onClick={() => setPayMethod(id)}
                        className={clsx(
                          'flex flex-col items-center gap-1 py-2.5 px-2 rounded-lg border text-xs font-medium transition-colors duration-150',
                          payMethod === id
                            ? 'border-[#1F1B16] bg-[#EFE9DF] text-[#1F1B16]'
                            : 'border-[#1F1B16]/[0.08] bg-white text-[#5E554A] hover:text-[#1F1B16]'
                        )}
                      >
                        <Icon size={16} strokeWidth={1.5} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {payMethod === 'room_charge' && (
                    <div className="mt-3 p-3 rounded-xl border border-[#1F1B16]/12 bg-[#F7F4EE] space-y-2">
                      <input
                        value={roomNumber}
                        onChange={(e) => setRoomNumber(e.target.value)}
                        className="w-full h-9 border border-[#1F1B16]/12 bg-white rounded-lg px-3 text-sm focus:outline-none focus:border-[#007AFF]"
                        placeholder="Room number (e.g. Room 304)"
                      />
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#5E554A] mb-1">
                          <span>Guest signature</span>
                          <button type="button" onClick={clearSign} className="inline-flex items-center gap-1 text-[#007AFF] hover:underline">
                            <RotateCcw size={12} strokeWidth={1.5} /> Clear
                          </button>
                        </div>
                        <canvas
                          ref={sigCanvasRef}
                          width={320}
                          height={68}
                          onMouseDown={startSign}
                          onMouseMove={drawSign}
                          onMouseUp={endSign}
                          onMouseLeave={endSign}
                          className="w-full h-16 bg-white border border-[#1F1B16]/12 rounded-lg cursor-crosshair"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleSettle}
                  disabled={payMethod === 'room_charge' && !roomNumber.trim()}
                  className="w-full h-10 rounded-lg bg-[#007AFF] text-white text-sm font-medium hover:bg-[#0066DD] disabled:opacity-40 transition-colors duration-150"
                >
                  Settle {fmt(grandTotal)} & close table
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
