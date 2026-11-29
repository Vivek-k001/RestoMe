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
    <div className="fixed inset-0 bg-[#1F1B16]/40 flex items-center justify-center z-50 p-4">
      <div className="bg-[#FDFBF7] rounded-2xl border border-[#1F1B16]/[0.08] shadow-[0_8px_24px_rgba(31,27,22,0.12)] w-full max-w-md flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-[#1F1B16]/[0.08] flex items-center justify-between">
          <div>
            <h3 className="text-base font-medium text-[#1F1B16]">Thermal check</h3>
            <p className="text-xs text-[#7B7266]">{order.tableNumber} · {paperWidth} roll</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex border border-[#1F1B16]/12 rounded-lg overflow-hidden text-xs font-mono">
              <button
                onClick={() => setPaperWidth('80mm')}
                className={`h-7 px-2.5 ${paperWidth === '80mm' ? 'bg-[#1F1B16] text-[#FDFBF7]' : 'bg-white text-[#5E554A]'}`}
              >
                80mm
              </button>
              <button
                onClick={() => setPaperWidth('58mm')}
                className={`h-7 px-2.5 ${paperWidth === '58mm' ? 'bg-[#1F1B16] text-[#FDFBF7]' : 'bg-white text-[#5E554A]'}`}
              >
                58mm
              </button>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7B7266] hover:bg-[#EFE9DF]">
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Physical Paper Receipt Moment */}
        <div className="flex-1 overflow-auto bg-[#EFE9DF] p-6 flex justify-center">
          <div
            className="bg-[#FFFFFF] border-t-4 border-dashed border-[#1F1B16]/20 shadow-[0_8px_24px_rgba(31,27,22,0.08)] p-5 font-mono text-[11px] leading-relaxed text-[#1F1B16] tabular"
            style={{ width: paperWidth === '80mm' ? '340px' : '256px' }}
          >
            <pre className="whitespace-pre-wrap break-words m-0">{receiptText}</pre>
            {signatureUrl && (
              <div className="mt-3 pt-2 border-t border-dashed border-[#1F1B16]/30">
                <p className="text-[10px] text-[#7B7266] mb-1">Guest folio signature</p>
                <img src={signatureUrl} alt="Guest signature" className="h-12 object-contain" />
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#1F1B16]/[0.08] flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 h-9 border border-[#1F1B16]/12 bg-white rounded-lg text-sm font-medium text-[#5E554A]"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 h-9 flex items-center justify-center gap-2 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-sm font-medium hover:bg-[#332D25]"
          >
            <Printer size={16} strokeWidth={1.5} /> Print receipt
          </button>
        </div>
      </div>
    </div>
  );
}
