import type { Order, VenueSettings } from './types';

function pad(str: string, width: number, right = false): string {
  const s = String(str).substring(0, width);
  return right ? s.padStart(width) : s.padEnd(width);
}

function divider(char = '-', len = 48): string {
  return char.repeat(len);
}

export function fmtMoney(n: number, currency = '$'): string {
  return `${currency}${n.toFixed(2)}`;
}

export function buildReceiptText(
  order: Order,
  venue: VenueSettings,
  paperWidth: '80mm' | '58mm' = '80mm',
  overrideDiscount?: number,
  overrideTip?: number
): string {
  const col = paperWidth === '80mm' ? 48 : 32;
  const cur = venue.currencySymbol || '$';
  const lines: string[] = [];

  const discount = overrideDiscount ?? order.discount ?? 0;
  const tip = overrideTip ?? order.tip ?? 0;
  const grandTotal = Math.max(0, order.subtotal + order.tax + order.serviceCharge - discount + tip);

  const center = (txt: string) => {
    const t = txt.substring(0, col);
    return t.padStart(Math.floor((col + t.length) / 2));
  };

  lines.push(divider('=', col));
  lines.push(center(venue.restaurantName.toUpperCase()));
  if (venue.tagline) lines.push(center(venue.tagline));
  lines.push(divider('=', col));
  lines.push(`Bill #: ${order.id.slice(-6).toUpperCase()}  |  Table: ${order.tableNumber}`);
  lines.push(`Waiter: ${order.waiterName}`);
  if (order.guestName) {
    lines.push(`Guest : ${order.guestName}${order.guestTier === 'VIP Gold' ? ' [VIP]' : ''}`);
  }
  lines.push(`Date  : ${new Date(order.createdAt).toLocaleString()}`);
  if (order.allergyWarnings.length > 0) {
    lines.push(`! ALLERGY NOTE: ${order.allergyWarnings.join(', ')}`);
  }
  lines.push(divider('-', col));

  if (col === 48) {
    lines.push(`${pad('Item', 24)}${pad('Qty', 5, true)}${pad('Rate', 9, true)}${pad('Amt', 10, true)}`);
    lines.push(divider('-', col));
    order.items.forEach((item) => {
      const lineTotal = item.qty * item.price;
      lines.push(
        `${pad(item.name, 24)}${pad(String(item.qty), 5, true)}${pad(fmtMoney(item.price, cur), 9, true)}${pad(fmtMoney(lineTotal, cur), 10, true)}`
      );
      if (item.notes) lines.push(`  * ${item.notes}`);
    });
  } else {
    lines.push(`${pad('Item', 16)}${pad('Qty', 4, true)}${pad('Amt', 12, true)}`);
    lines.push(divider('-', col));
    order.items.forEach((item) => {
      const lineTotal = item.qty * item.price;
      lines.push(
        `${pad(item.name, 16)}${pad(String(item.qty), 4, true)}${pad(fmtMoney(lineTotal, cur), 12, true)}`
      );
    });
  }

  lines.push(divider('-', col));
  const labelW = col - 10;
  lines.push(`${pad('Subtotal:', labelW)}${pad(fmtMoney(order.subtotal, cur), 10, true)}`);
  lines.push(`${pad(`Tax (${venue.taxRatePercent}%):`, labelW)}${pad(fmtMoney(order.tax, cur), 10, true)}`);
  if (order.serviceCharge > 0) {
    lines.push(`${pad(`Service (${venue.serviceChargePercent}%):`, labelW)}${pad(fmtMoney(order.serviceCharge, cur), 10, true)}`);
  }
  if (discount > 0) {
    lines.push(`${pad('Discount:', labelW)}${pad(`-${fmtMoney(discount, cur)}`, 10, true)}`);
  }
  if (tip > 0) {
    lines.push(`${pad('Tip:', labelW)}${pad(fmtMoney(tip, cur), 10, true)}`);
  }
  lines.push(divider('=', col));
  lines.push(`${pad('GRAND TOTAL:', labelW)}${pad(fmtMoney(grandTotal, cur), 10, true)}`);
  if (order.payment?.splitMode === 'equal' && order.payment.splitCount && order.payment.splitCount > 1) {
    lines.push(
      `${pad(`Per Guest (${order.payment.splitCount}x):`, labelW)}${pad(fmtMoney(grandTotal / order.payment.splitCount, cur), 10, true)}`
    );
  }
  if (order.payment?.method) {
    const m = order.payment.method === 'room_charge'
      ? `ROOM CHARGE (Rm ${order.payment.roomNumber || '-'})`
      : order.payment.method.toUpperCase();
    lines.push(`Payment: ${m} [${order.payment.status.toUpperCase()}]`);
  }
  lines.push(divider('=', col));
  lines.push(center(venue.receiptFooter || 'Thank you for dining with us!'));
  lines.push('');

  return lines.join('\n');
}

export function triggerThermalPrint(receiptText: string, paperWidth: '80mm' | '58mm' = '80mm', signatureUrl?: string) {
  const wMm = paperWidth === '80mm' ? '74mm' : '54mm';
  const win = window.open('', '_blank', 'width=420,height=680');
  if (!win) {
    window.print();
    return;
  }
  const sigHtml = signatureUrl
    ? `<div style="margin-top:8px;border-top:1px dashed #000;padding-top:6px;">
         <div style="font-size:10px;margin-bottom:2px;">Guest Room Folio Signature:</div>
         <img src="${signatureUrl}" style="max-width:100%;height:48px;object-fit:contain;" />
       </div>`
    : '';
  win.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Thermal Receipt</title>
        <style>
          @page { margin: 0; size: ${paperWidth} auto; }
          body { font-family: 'Courier New', Courier, monospace; font-size: 11px; width: ${wMm}; margin: 0 auto; padding: 6px; color: #000; background: #fff; }
          pre { margin: 0; white-space: pre-wrap; word-break: break-word; line-height: 1.35; }
        </style>
      </head>
      <body>
        <pre>${receiptText}</pre>
        ${sigHtml}
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); window.close(); }, 150);
          };
        </script>
      </body>
    </html>
  `);
  win.document.close();
}
