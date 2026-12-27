'use client';

import { FileDown } from 'lucide-react';
import { formatStorePrice, useStoreLocation } from '@/lib/location';
import { useStorePreferences } from '@/lib/preferences';

export interface InvoiceOrder {
  _id: string;
  orderNumber: string;
  customerEmail?: string;
  totalAmount: number;
  subtotalAmount?: number;
  discountAmount?: number;
  promoCode?: string;
  status: string;
  shippingAddress: string;
  createdAt?: string;
  items: Array<{ sku: string; name: string; unitPrice: number; quantity: number }>;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function InvoiceButton({ order }: { order: InvoiceOrder }) {
  const location = useStoreLocation();
  const { isAr } = useStorePreferences();

  const handleOpenInvoice = () => {
    const win = window.open('', '_blank', 'width=860,height=920');
    if (!win) return;

    const subtotal =
      order.subtotalAmount ??
      order.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const discount = order.discountAmount ?? 0;

    const rowsHtml = order.items
      .map(
        (item) => `
        <tr>
          <td><strong>${escapeHtml(item.name)}</strong><br/><span style="color:#64748B;font-size:11px;">SKU: ${escapeHtml(item.sku)}</span></td>
          <td style="text-align:center;">${item.quantity}</td>
          <td style="text-align:right;">${escapeHtml(formatStorePrice(item.unitPrice, location.code, true))}</td>
          <td style="text-align:right;font-weight:700;">${escapeHtml(formatStorePrice(item.unitPrice * item.quantity, location.code, true))}</td>
        </tr>`,
      )
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(order.orderNumber)} — SHEHAB STUDIO</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #26201D; margin: 0; padding: 36px; background: #EBE4DC; }
    .sheet { max-width: 760px; margin: 0 auto; background: #fff; border: 1px solid #CBD5E1; border-radius: 16px; padding: 36px; box-shadow: 0 12px 30px rgba(40,34,32,0.06); }
    .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #F5E5DE; padding-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 900; color: #26201D; letter-spacing: 0.4px; }
    .brand span { color: #6F3928; }
    .badge { display: inline-block; background: #FBF4F1; color: #6F3928; padding: 5px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 22px 0; font-size: 13px; }
    .card { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px; }
    .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.8px; color: #64748B; font-weight: 700; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { background: #282220; color: #fff; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
    td { padding: 12px; border-bottom: 1px solid #E2E8F0; }
    .totals { margin-top: 20px; margin-left: auto; width: 300px; font-size: 13px; }
    .trow { display: flex; justify-content: space-between; padding: 6px 0; color: #475569; }
    .tgrand { border-top: 2px solid #26201D; margin-top: 8px; padding-top: 10px; font-size: 17px; font-weight: 900; color: #26201D; }
    .actions { margin-top: 24px; display: flex; justify-content: flex-end; gap: 10px; }
    .btn { background: #6F3928; color: #fff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 700; cursor: pointer; font-size: 13px; }
    @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; border: none; } .actions { display: none; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="brand">SHEHAB <span>STUDIO</span></div>
        <div style="font-size:12px;color:#64748B;margin-top:4px;">Official Digital Tax Invoice &amp; Dispatch Receipt</div>
      </div>
      <div style="text-align:right;">
        <div class="badge">${escapeHtml(order.status)}</div>
        <div style="font-family:monospace;font-weight:800;font-size:14px;margin-top:8px;">${escapeHtml(order.orderNumber)}</div>
        <div style="font-size:11px;color:#64748B;">${order.createdAt ? new Date(order.createdAt).toLocaleString() : new Date().toLocaleString()}</div>
      </div>
    </div>

    <div class="meta">
      <div class="card">
        <div class="lbl">Billed To</div>
        <div style="font-weight:700;">${escapeHtml(order.customerEmail || 'Valued SHEHAB STUDIO Customer')}</div>
      </div>
      <div class="card">
        <div class="lbl">Shipping Destination (${escapeHtml(location.name)})</div>
        <div style="font-weight:600;">${escapeHtml(order.shippingAddress)}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Product</th>
          <th style="text-align:center;">Qty</th>
          <th style="text-align:right;">Unit Price</th>
          <th style="text-align:right;">Line Total</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div class="totals">
      <div class="trow"><span>Subtotal</span><span>${escapeHtml(formatStorePrice(subtotal, location.code, true))}</span></div>
      ${
        discount > 0
          ? `<div class="trow" style="color:#059669;font-weight:700;"><span>Promo (${escapeHtml(order.promoCode || 'DISCOUNT')})</span><span>-${escapeHtml(formatStorePrice(discount, location.code, true))}</span></div>`
          : ''
      }
      <div class="trow"><span>Fulfillment</span><span style="color:#6F3928;font-weight:700;">Included</span></div>
      <div class="trow tgrand"><span>Total Paid</span><span>${escapeHtml(formatStorePrice(order.totalAmount, location.code, true))}</span></div>
    </div>

    <div style="margin-top:28px;border-top:1px solid #E2E8F0;padding-top:14px;font-size:11px;color:#64748B;">
      Thank you for shopping at SHEHAB STUDIO • Authentic Consoles &amp; Tech • support@shehabstudio.com
    </div>

    <div class="actions">
      <button class="btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  return (
    <button
      type="button"
      onClick={handleOpenInvoice}
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-brand-50/70 px-4 py-2.5 text-xs font-bold text-brand-800 transition hover:bg-brand-100"
    >
      <FileDown className="h-3.5 w-3.5" />
      <span>{isAr ? 'فاتورة PDF' : 'PDF Invoice'}</span>
    </button>
  );
}
