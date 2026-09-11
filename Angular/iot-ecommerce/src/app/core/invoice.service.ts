import { Injectable } from '@angular/core';
import { Order, OrderItem } from './models';

export interface InvoiceBuyer {
  name: string;
  email: string;
}

export interface InvoiceLine {
  invoiceNumber: string;
  invoiceDate: string;
  orderId: number;
  paymentId: string;
  productType: string;
  product: string;
  sku: string;
  plan: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  gstRate: number;
  gstAmount: number;
  shipping: number;
  lineTotal: number;
  orderTotal: number;
}

@Injectable({ providedIn: 'root' })
export class InvoiceService {
  invoiceNumber(order: Pick<Order, 'id'>): string {
    return `INV-${String(order.id).padStart(6, '0')}`;
  }

  invoiceFileName(order: Pick<Order, 'id'>): string {
    return `PristaTech-Invoice-${this.invoiceNumber(order)}.pdf`;
  }

  paidOrders(orders: Order[]): Order[] {
    return orders.filter((order) => order.paymentStatus === 2);
  }

  async downloadInvoice(order: Order, buyer: InvoiceBuyer): Promise<void> {
    if (order.paymentStatus !== 2) throw new Error('An invoice is available only for paid orders.');
    const pdf = await this.createInvoicePdf(order, buyer);
    pdf.save(this.invoiceFileName(order));
  }

  private async createInvoicePdf(order: Order, buyer: InvoiceBuyer) {
    const [{ jsPDF }, autoTableModule] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable')
    ]);
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const money = (value: number) => this.money(value);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.text('PristaTech', 14, 18);
    pdf.setFontSize(15);
    pdf.text('TAX INVOICE', 196, 18, { align: 'right' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('support@pristatech.com', 14, 24);
    pdf.text(`Invoice: ${this.invoiceNumber(order)}`, 196, 25, { align: 'right' });
    pdf.text(`Invoice date: ${this.date(order.createdAtUtc)}`, 196, 30, { align: 'right' });

    pdf.setDrawColor(205, 213, 221);
    pdf.line(14, 35, 196, 35);
    pdf.setFont('helvetica', 'bold');
    pdf.text('BILL TO', 14, 43);
    pdf.text('ORDER DETAILS', 112, 43);
    pdf.setFont('helvetica', 'normal');
    const buyerLines = [buyer.name || 'Customer', buyer.email, order.shippingAddress || 'Digital delivery - no shipping address']
      .filter(Boolean);
    pdf.text(buyerLines, 14, 49, { maxWidth: 85 });
    pdf.text([
      `Order ID: #${order.id}`,
      `Payment: Paid`,
      `Payment ID: ${order.razorpayPaymentId || order.razorpayOrderId || '-'}`
    ], 112, 49, { maxWidth: 84 });

    const tableStart = 49 + Math.max(buyerLines.length, 3) * 5 + 5;
    autoTableModule.default(pdf, {
      startY: tableStart,
      head: [['Type', 'Item / SKU / Plan', 'Qty', 'Unit price', 'GST', 'Line total']],
      body: order.items.map((item) => [
        this.productType(item),
        [this.itemTitle(item), item.sku, item.planType].filter(Boolean).join('\n'),
        String(item.quantity),
        money(item.unitPrice),
        `${this.number(item.gstRate).toFixed(2)}%\n${money(this.number(item.taxAmount))}`,
        money(this.lineTotal(item))
      ]),
      theme: 'grid',
      headStyles: { fillColor: [22, 78, 89], textColor: 255, fontStyle: 'bold' },
      styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.2, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 20 }, 1: { cellWidth: 65 }, 2: { cellWidth: 12, halign: 'right' },
        3: { cellWidth: 27, halign: 'right' }, 4: { cellWidth: 25, halign: 'right' },
        5: { cellWidth: 31, halign: 'right' }
      },
      margin: { left: 14, right: 14, bottom: 34 },
      didDrawPage: () => {
        pdf.setFontSize(8);
        pdf.setTextColor(100);
        pdf.text(`Invoice ${this.invoiceNumber(order)}`, 14, 290);
        pdf.text(`Page ${pdf.getNumberOfPages()}`, 196, 290, { align: 'right' });
        pdf.setTextColor(0);
      }
    });

    let y = ((pdf as typeof pdf & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? tableStart) + 7;
    if (y > 244) {
      pdf.addPage();
      y = 20;
    }
    const totals = this.orderTotals(order);
    const totalRows: Array<[string, number]> = [
      ['Subtotal', order.subtotalAmount],
      ['Discount', -order.discountPrice],
      ['GST', totals.tax],
      ['Shipping', order.shippingPrice],
      ['Grand Total', order.totalAmount]
    ];
    autoTableModule.default(pdf, {
      startY: y,
      body: totalRows.map(([label, value]) => [label, money(value)]),
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 1.7 },
      tableWidth: 91,
      columnStyles: { 0: { halign: 'right', fontStyle: 'bold', cellWidth: 53 }, 1: { halign: 'right', cellWidth: 38 } },
      margin: { left: 105, right: 14 },
      didParseCell: (data) => {
        if (data.row.index === totalRows.length - 1) {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fillColor = [235, 246, 247];
        }
      }
    });
    return pdf;
  }

  printInvoice(order: Order, buyer: InvoiceBuyer): void {
    if (order.paymentStatus !== 2) throw new Error('An invoice is available only for paid orders.');
    if (typeof window === 'undefined') throw new Error('Printing is not available on this device.');
    const target = window.open('', '_blank', 'width=900,height=700');
    if (!target) throw new Error('Allow pop-ups to print the invoice.');
    target.opener = null;
    target.document.open();
    target.document.write(this.printDocument(order, buyer));
    target.document.close();
    target.focus();
    window.setTimeout(() => target.print(), 150);
  }

  async exportExcel(orders: Order[], buyer: InvoiceBuyer): Promise<void> {
    const paid = this.paidOrders(orders);
    if (!paid.length) throw new Error('There are no paid invoices to export.');
    const ExcelJS = await import('exceljs');
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'PristaTech';
    workbook.created = new Date();
    const totals = this.accountTotals(paid);
    const summary = workbook.addWorksheet('Summary');
    summary.addRows([
      ['PristaTech - Account Invoice Summary'],
      ['Customer', buyer.name], ['Email', buyer.email], ['Generated', new Date().toISOString()],
      [], ['Paid orders', paid.length], ['Line items', paid.reduce((sum, order) => sum + order.items.length, 0)],
      ['Subtotal', totals.subtotal], ['Discount', totals.discount], ['GST', totals.tax],
      ['Shipping', totals.shipping], ['Grand total', totals.total]
    ]);
    summary.getColumn(1).width = 34;
    summary.getColumn(2).width = 28;
    summary.getRow(1).font = { bold: true, size: 16 };
    const exportedRows = this.exportRows(paid);
    const columns = Object.keys(exportedRows[0]);
    const lines = workbook.addWorksheet('Invoice Lines');
    lines.addRow(columns);
    for (const row of exportedRows) lines.addRow(columns.map((column) => row[column]));
    lines.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    lines.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF164E59' } };
    lines.views = [{ state: 'frozen', ySplit: 1 }];
    lines.columns.forEach((column) => { column.width = 18; });
    const bytes = await workbook.xlsx.writeBuffer();
    this.downloadBlob('PristaTech-Total-Invoices.xlsx', new Uint8Array(bytes), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  exportCsv(orders: Order[], buyer: InvoiceBuyer): void {
    const paid = this.paidOrders(orders);
    if (!paid.length) throw new Error('There are no paid invoices to export.');
    const columns = Object.keys(this.exportRows(paid)[0]);
    const rows = this.exportRows(paid).map((row) => columns.map((column) => this.csvCell(row[column])).join(','));
    const totals = this.accountTotals(paid);
    rows.push('');
    rows.push(['ACCOUNT TOTALS', '', '', '', '', buyer.name, buyer.email, '', '', '', totals.subtotal, totals.discount, '', totals.tax, totals.shipping, '', totals.total]
      .map((value) => this.csvCell(value)).join(','));
    const csv = `\uFEFF${columns.map((column) => this.csvCell(column)).join(',')}\r\n${rows.join('\r\n')}`;
    this.downloadBlob('PristaTech-Total-Invoices.csv', new TextEncoder().encode(csv), 'text/csv;charset=utf-8');
  }

  exportRows(orders: Order[]): Array<Record<string, string | number>> {
    return this.paidOrders(orders).flatMap((order) => order.items.map((item) => ({
      'Invoice Number': this.invoiceNumber(order),
      'Invoice Date': order.createdAtUtc,
      'Order ID': order.id,
      'Payment ID': this.spreadsheetText(order.razorpayPaymentId || order.razorpayOrderId || ''),
      'Product Type': this.productType(item),
      'Product': this.spreadsheetText(this.itemTitle(item)),
      'SKU': this.spreadsheetText(item.sku || ''),
      'Plan': this.spreadsheetText(item.planType || ''),
      'Quantity': item.quantity,
      'Unit Price': this.number(item.unitPrice),
      'Line Subtotal': this.number(item.unitPrice) * this.number(item.quantity),
      'Discount': this.number(item.discountAmount),
      'GST Rate': this.number(item.gstRate),
      'GST Amount': this.number(item.taxAmount),
      'Shipping': this.number(item.shippingAmount),
      'Line Total': this.lineTotal(item),
      'Order Total': this.number(order.totalAmount)
    })));
  }

  private printDocument(order: Order, buyer: InvoiceBuyer): string {
    const e = (value: unknown) => this.escapeHtml(String(value ?? ''));
    const rows = order.items.map((item) => `<tr>
      <td>${e(this.productType(item))}</td><td><strong>${e(this.itemTitle(item))}</strong><small>${e(item.sku || '')}${item.planType ? ` · ${e(item.planType)}` : ''}</small></td>
      <td class="number">${e(item.quantity)}</td><td class="number">${e(this.money(item.unitPrice))}</td>
      <td class="number">${e(this.number(item.gstRate).toFixed(2))}%<small>${e(this.money(this.number(item.taxAmount)))}</small></td>
      <td class="number">${e(this.money(this.lineTotal(item)))}</td></tr>`).join('');
    const totals = this.orderTotals(order);
    return `<!doctype html><html><head><meta charset="utf-8"><title>${e(this.invoiceNumber(order))}</title><style>
      @page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{margin:0;color:#172b34;font:12px Arial,sans-serif}.invoice{width:100%}
      header{display:flex;justify-content:space-between;border-bottom:1px solid #ccd7dc;padding-bottom:12px}h1,h2,p{margin:0}.brand h1{color:#164e59;font-size:25px}.brand p{margin-top:4px}.title{text-align:right}.title h2{font-size:20px}.title p{margin-top:4px}
      .details{display:grid;grid-template-columns:1fr 1fr;gap:25px;padding:16px 0}.details h3{font-size:11px;letter-spacing:.08em;margin:0 0 7px}.details p{line-height:1.55}.order{text-align:right}
      table{width:100%;border-collapse:collapse;page-break-inside:auto}thead{display:table-header-group}tr{page-break-inside:avoid}th{background:#164e59;color:#fff;text-align:left;padding:8px 6px}td{border:1px solid #d6e0e4;padding:7px 6px;vertical-align:top}td small{display:block;color:#60747d;margin-top:3px}.number{text-align:right;white-space:nowrap}
      .totals{width:46%;margin:12px 0 0 auto}.totals td{border:0;border-bottom:1px solid #e0e7ea}.totals tr:last-child{font-size:14px;font-weight:bold;background:#edf7f7}.footer{margin-top:18px;border-top:1px solid #ccd7dc;padding-top:8px;text-align:center;color:#60747d}
      @media screen{body{background:#e8edf0;padding:24px}.invoice{max-width:210mm;min-height:267mm;margin:auto;background:#fff;padding:14mm;box-shadow:0 3px 18px #0002}}
      @media print{body{background:#fff}.invoice{padding:0;box-shadow:none}.no-print{display:none!important}}
    </style></head><body><main class="invoice"><header><div class="brand"><h1>PristaTech</h1><p>support@pristatech.com</p></div><div class="title"><h2>TAX INVOICE</h2><p>${e(this.invoiceNumber(order))}</p><p>${e(this.date(order.createdAtUtc))}</p></div></header>
    <section class="details"><div><h3>BILL TO</h3><p><strong>${e(buyer.name || 'Customer')}</strong><br>${e(buyer.email)}<br>${e(order.shippingAddress || 'Digital delivery - no shipping address')}</p></div><div class="order"><h3>ORDER DETAILS</h3><p>Order ID: #${e(order.id)}<br>Payment: Paid<br>Payment ID: ${e(order.razorpayPaymentId || order.razorpayOrderId || '-')}</p></div></section>
    <table><thead><tr><th>Type</th><th>Item / SKU / Plan</th><th class="number">Qty</th><th class="number">Unit price</th><th class="number">GST</th><th class="number">Line total</th></tr></thead><tbody>${rows}</tbody></table>
    <table class="totals"><tbody><tr><td>Subtotal</td><td class="number">${e(this.money(order.subtotalAmount))}</td></tr><tr><td>Discount</td><td class="number">-${e(this.money(order.discountPrice))}</td></tr><tr><td>GST</td><td class="number">${e(this.money(totals.tax))}</td></tr><tr><td>Shipping</td><td class="number">${e(this.money(order.shippingPrice))}</td></tr><tr><td>Grand Total</td><td class="number">${e(this.money(order.totalAmount))}</td></tr></tbody></table>
    <p class="footer">Thank you for shopping with PristaTech.</p></main></body></html>`;
  }

  private accountTotals(orders: Order[]) {
    return orders.reduce((totals, order) => {
      totals.subtotal += this.number(order.subtotalAmount);
      totals.discount += this.number(order.discountPrice);
      totals.tax += this.orderTotals(order).tax;
      totals.shipping += this.number(order.shippingPrice);
      totals.total += this.number(order.totalAmount);
      return totals;
    }, { subtotal: 0, discount: 0, tax: 0, shipping: 0, total: 0 });
  }

  private orderTotals(order: Order) {
    return { tax: Math.max(0, this.number(order.totalAmount) - this.number(order.subtotalAmount) - this.number(order.shippingPrice) + this.number(order.discountPrice)) };
  }

  private lineTotal(item: OrderItem): number {
    return this.number(item.unitPrice) * this.number(item.quantity) - this.number(item.discountAmount) + this.number(item.taxAmount) + this.number(item.shippingAmount);
  }

  private productType(item: OrderItem): string {
    return item.productKind?.toLowerCase() === 'software' ? 'Software' : 'Product';
  }

  private itemTitle(item: OrderItem): string {
    return item.productTitle?.trim() || `Product #${item.productId}`;
  }

  private money(value: number): string {
    return `INR ${this.number(value).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  private date(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private number(value: unknown): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private spreadsheetText(value: string): string {
    return /^[=+\-@]/.test(value.trimStart()) ? `'${value}` : value;
  }

  private csvCell(value: unknown): string {
    const safe = typeof value === 'string' ? this.spreadsheetText(value) : String(value ?? '');
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
  }

  private downloadBlob(name: string, content: ArrayBuffer | Uint8Array, type: string): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') throw new Error('Downloads are not available on this device.');
    const blobContent = content instanceof Uint8Array ? content.slice().buffer as ArrayBuffer : content;
    const url = URL.createObjectURL(new Blob([blobContent], { type }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
