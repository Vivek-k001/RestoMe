import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { buildReceiptText, triggerThermalPrint } from '@shared/thermalPrinter';
import type { Order, VenueSettings } from '@shared/types';

interface Props {
  order: Order;
  venue: VenueSettings;
  discount?: number;
  tip?: number;
  signatureUrl?: string;
  onClose: () => void;
}

export default function ThermalReceiptModal({ order, venue, discount, tip, signatureUrl, onClose }: Props) {
  const [paperWidth, setPaperWidth] = useState<'80mm' | '58mm'>('80mm');
  const receiptText = buildReceiptText(order, venue, paperWidth, discount, tip);

  function handlePrint() {
    triggerThermalPrint(receiptText, paperWidth, signatureUrl);
  }

  return (
    <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Thermal Receipt Preview</h3>
            <p className="text-xs text-slate-500">{order.tableNumber} · Monospace POS format</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex border border-slate-200 rounded-lg overflow-hidden text-xs font-semibold">
              <button
                onClick={() => setPaperWidth('80mm')}
                className={`px-2.5 py-1 ${paperWidth === '80mm' ? 'bg-[#007AFF] text-white' : 'bg-white text-slate-600'}`}
              >
                80mm
              </button>
              <button
                onClick={() => setPaperWidth('58mm')}
                className={`px-2.5 py-1 ${paperWidth === '58mm' ? 'bg-[#007AFF] text-white' : 'bg-white text-slate-600'}`}
              >
                58mm
              </button>
            </div>
            <button onClick={onClose} className="p-1.5 rounded hover:bg-slate-100 text-slate-500">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Receipt Paper Preview */}
        <div className="flex-1 overflow-auto bg-slate-100 p-5 flex justify-center">
          <div
            className="bg-white border border-slate-300 shadow-sm p-4 font-mono text-[11px] leading-relaxed text-slate-900"
            style={{ width: paperWidth === '80mm' ? '340px' : '250px' }}
          >
            <pre className="whitespace-pre-wrap break-words m-0">{receiptText}</pre>
            {signatureUrl && (
              <div className="mt-3 pt-2 border-t border-dashed border-slate-400">
                <p className="text-[10px] text-slate-500 mb-1">Room Charge Signature:</p>
                <img src={signatureUrl} alt="Guest Signature" className="h-12 object-contain" />
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-[#007AFF] text-white text-sm font-semibold hover:bg-[#0066DD]"
          >
            <Printer size={15} /> Print {paperWidth} Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
