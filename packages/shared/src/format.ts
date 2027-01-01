export function formatRupiah(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("id-ID").format(safe);
}

export function formatDateID(date: Date | string, withTime = false): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Asia/Makassar",
  }).format(d);
}

export function formatDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateStart(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  // Asia/Makassar is UTC+8
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, -8, 0, 0, 0));
}

export function parseDateEnd(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 15, 59, 59, 999));
}

export function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function formatOpeningHours(openingTime: string, closingTime: string): string {
  const open = openingTime.replace(":", ".");
  const close = closingTime.replace(":", ".");
  return `Setiap hari, ${open} – ${close} WITA`;
}

export function buildWaOrderUrl(params: {
  storePhone: string;
  storeName: string;
  customerName: string;
  note?: string;
  items: { name: string; unit: string; qty: number; price: number }[];
}): string {
  const total = params.items.reduce((acc, item) => acc + item.qty * item.price, 0);
  const lines: string[] = [
    `Halo ${params.storeName}, saya ingin pesan (ambil di toko):`,
    "",
    ...params.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} — ${item.qty} ${item.unit} x ${formatRupiah(item.price)} = ${formatRupiah(item.qty * item.price)}`
    ),
    "",
    `Total sementara: *${formatRupiah(total)}*`,
    `Nama: ${params.customerName}`,
    "Pengambilan: Ambil di toko",
  ];

  if (params.note?.trim()) {
    lines.push(`Catatan: ${params.note.trim()}`);
  }
  lines.push("", "Mohon siapkan barangnya dan info ketersediaannya ya. Terima kasih!");

  return `https://wa.me/${normalizeWaPhone(params.storePhone)}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildWaReceiptUrl(params: {
  customerPhone?: string | null;
  storeName: string;
  invoiceNo: string;
  date: Date | string;
  paymentMethod: string;
  totalAmount: number;
  paidAmount: number;
  changeAmount: number;
  items: { productName: string; unit: string; qty: number; unitPrice: number; subtotal: number }[];
  footer?: string;
}): string {
  const lines: string[] = [
    `*STRUK ${params.storeName}*`,
    `No: ${params.invoiceNo}`,
    `Tanggal: ${formatDateID(params.date, true)} WITA`,
    `Metode: ${params.paymentMethod}`,
    "----------------------------",
    ...params.items.map(
      (item) =>
        `${item.productName}\n${item.qty} ${item.unit} x ${formatRupiah(item.unitPrice)} = ${formatRupiah(item.subtotal)}`
    ),
    "----------------------------",
    `*Total: ${formatRupiah(params.totalAmount)}*`,
    `Bayar: ${formatRupiah(params.paidAmount)}`,
    ...(params.paymentMethod === "CASH"
      ? [`Kembali: ${formatRupiah(params.changeAmount)}`]
      : []),
    "",
    params.footer || "Terima kasih sudah berbelanja!",
  ];

  const phone = params.customerPhone ? normalizeWaPhone(params.customerPhone) : "";
  const text = encodeURIComponent(lines.join("\n"));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function makeDocNo(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case "CASH":
      return "Tunai";
    case "QRIS":
      return "QRIS";
    case "TRANSFER":
      return "Transfer Bank";
    default:
      return method;
  }
}

export function stockStatusInfo(stock: number, minStock: number) {
  if (stock <= 0) {
    return { key: "OUT" as const, label: "Habis" };
  }
  if (stock <= minStock) {
    return { key: "LOW" as const, label: "Stok Menipis" };
  }
  return { key: "OK" as const, label: "Tersedia" };
}
