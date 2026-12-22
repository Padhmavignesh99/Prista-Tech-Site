import { describe, expect, it, vi } from 'vitest';
import { Order } from './models';
import { InvoiceService } from './invoice.service';

function makeOrder(id: number, paymentStatus: number, productKind: string): Order {
  return {
    id,
    userId: '7',
    shippingAddress: productKind === 'Software' ? '' : 'Chennai, Tamil Nadu - 600001',
    subtotalAmount: 1000,
    shippingPrice: productKind === 'Software' ? 0 : 50,
    discountPrice: 100,
    totalAmount: productKind === 'Software' ? 1080 : 1130,
    status: 2,
    paymentStatus,
    razorpayOrderId: `order_${id}`,
    razorpayPaymentId: `pay_${id}`,
    createdAtUtc: '2026-09-10T10:00:00Z',
    updatedAtUtc: '2026-09-10T10:00:00Z',
    items: [{
      id,
      orderId: id,
      productId: id + 100,
      productTitle: productKind === 'Software' ? '=Unsafe App' : 'IoT Gateway',
      sku: `SKU-${id}`,
      productKind,
      planType: productKind === 'Software' ? 'Individual Plan' : undefined,
      quantity: 2,
      unitPrice: 500,
      discountAmount: 100,
      gstRate: 18,
      taxAmount: 180,
      shippingAmount: productKind === 'Software' ? 0 : 50
    }],
    shipments: []
  };
}

describe('InvoiceService', () => {
  const service = new InvoiceService();

  it('creates deterministic invoice numbers and exports only paid product and software lines', () => {
    const product = makeOrder(12, 2, 'Physical');
    const software = makeOrder(13, 2, 'Software');
    const unpaid = makeOrder(14, 1, 'Physical');

    expect(service.invoiceNumber(product)).toBe('INV-000012');
    const rows = service.exportRows([product, software, unpaid]);
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row['Product Type'])).toEqual(['Product', 'Software']);
    expect(rows.map((row) => row['Order ID'])).toEqual([12, 13]);
    expect(rows[1]['Product']).toBe("'=Unsafe App");
  });

  it('renders a clean A4 portrait print document with historical invoice fields', () => {
    const html = (service as unknown as { printDocument(order: Order, buyer: { name: string; email: string }): string })
      .printDocument(makeOrder(13, 2, 'Software'), { name: 'Buyer Name', email: 'buyer@example.com' });

    expect(html).toContain('@page{size:A4 portrait');
    expect(html).toContain('INV-000013');
    expect(html).toContain('Digital delivery - no shipping address');
    expect(html).toContain('Individual Plan');
    expect(html).toContain('INR 1,080.00');
    expect(html).not.toContain('Download Excel');
    expect(html).not.toContain('CSV');
  });

  it('builds and names an A4 PDF invoice', async () => {
    const order = makeOrder(12, 2, 'Physical');
    const pdf = await (service as unknown as { createInvoicePdf(order: Order, buyer: { name: string; email: string }): Promise<{ internal: { pageSize: { getWidth(): number; getHeight(): number } } }> })
      .createInvoicePdf(order, { name: 'Buyer', email: 'buyer@example.com' });
    expect(service.invoiceFileName(order)).toBe('PristaTech-Invoice-INV-000012.pdf');
    expect(pdf.internal.pageSize.getWidth()).toBeCloseTo(210, 0);
    expect(pdf.internal.pageSize.getHeight()).toBeCloseTo(297, 0);
  });

  it('creates a two-sheet Excel workbook and a CSV with an account totals row', async () => {
    const captures: Array<{ name: string; content: ArrayBuffer | Uint8Array }> = [];
    const target = service as unknown as { downloadBlob(name: string, content: ArrayBuffer | Uint8Array, type: string): void };
    const originalDownload = target.downloadBlob;
    target.downloadBlob = vi.fn((name: string, content: ArrayBuffer | Uint8Array) => {
      captures.push({ name, content });
    });
    const orders = [makeOrder(12, 2, 'Physical'), makeOrder(13, 2, 'Software'), makeOrder(14, 1, 'Physical')];

    await service.exportExcel(orders, { name: 'Buyer', email: 'buyer@example.com' });
    service.exportCsv(orders, { name: 'Buyer', email: 'buyer@example.com' });

    const { unzipSync, strFromU8 } = await import('fflate');
    const files = unzipSync(new Uint8Array(captures[0].content));
    const workbook = new DOMParser().parseFromString(strFromU8(files['xl/workbook.xml']), 'application/xml');
    expect(captures[0].name).toBe('PristaTech-Total-Invoices.xlsx');
    expect(Array.from(workbook.querySelectorAll('sheet'), sheet => sheet.getAttribute('name')))
      .toEqual(['Summary', 'Invoice Lines']);
    expect(files['xl/worksheets/sheet1.xml']).toBeDefined();
    expect(files['xl/worksheets/sheet2.xml']).toBeDefined();
    expect(captures[1].name).toBe('PristaTech-Total-Invoices.csv');
    const csv = new TextDecoder().decode(captures[1].content);
    expect(csv).toContain('ACCOUNT TOTALS');
    expect(csv).toContain('INV-000012');
    expect(csv).toContain('INV-000013');
    expect(csv).not.toContain('INV-000014');
    target.downloadBlob = originalDownload;
  }, 30000);

  it('reports a blocked print window instead of silently failing', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    expect(() => service.printInvoice(makeOrder(12, 2, 'Physical'), { name: 'Buyer', email: '' }))
      .toThrow('Allow pop-ups to print the invoice.');
    open.mockRestore();
  });

  it('rejects individual invoice generation for unpaid orders', async () => {
    const unpaid = makeOrder(15, 1, 'Software');
    await expect(service.downloadInvoice(unpaid, { name: 'Buyer', email: '' }))
      .rejects.toThrow('only for paid orders');
    expect(() => service.printInvoice(unpaid, { name: 'Buyer', email: '' })).toThrow('only for paid orders');
  });
});
