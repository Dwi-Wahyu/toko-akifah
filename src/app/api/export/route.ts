import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import {
  formatDateID,
  parseDateEnd,
  parseDateStart,
  paymentMethodLabel,
} from "@/lib/format";

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "transactions";
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const fromDate = from ? parseDateStart(from) : undefined;
  const toDate = to ? parseDateEnd(to) : undefined;

  let filename = `toko-akifah-${type}.csv`;
  let csv = "";

  if (type === "transactions") {
    const rows = await prisma.transaction.findMany({
      where: {
        ...(fromDate || toDate
          ? { createdAt: { ...(fromDate ? { gte: fromDate } : {}), ...(toDate ? { lte: toDate } : {}) } }
          : {}),
      },
      include: { cashier: { select: { name: true } }, items: true },
      orderBy: { createdAt: "desc" },
    });
    csv = toCsv(
      ["No Struk", "Tanggal (WITA)", "Kasir", "Metode", "Item", "Total Penjualan", "HPP", "Laba Kotor", "Bayar", "Kembali"],
      rows.map((t) => [
        t.invoiceNo,
        formatDateID(t.createdAt, true),
        t.cashier.name,
        paymentMethodLabel(t.paymentMethod),
        t.items.map((i) => `${i.productName} (${i.qty} ${i.unit})`).join("; "),
        t.totalAmount,
        t.totalCost,
        t.totalAmount - t.totalCost,
        t.paidAmount,
        t.changeAmount,
      ])
    );
    filename = `laporan-transaksi-${from || "semua"}-${to || "hari-ini"}.csv`;
  } else if (type === "purchases") {
    const rows = await prisma.stockPurchase.findMany({
      include: { user: { select: { name: true } }, items: true },
      orderBy: { purchasedAt: "desc" },
    });
    csv = toCsv(
      ["No Belanja", "Tanggal", "Supplier", "Dicatat Oleh", "Item", "Total Belanja", "Catatan"],
      rows.map((p) => [
        p.purchaseNo,
        formatDateID(p.purchasedAt),
        p.supplierName || "-",
        p.user.name,
        p.items.map((i) => `${i.productName} (${i.qty} x ${i.unitCost})`).join("; "),
        p.totalAmount,
        p.note || "-",
      ])
    );
    filename = "laporan-belanja-stok.csv";
  } else if (type === "expenses") {
    const rows = await prisma.operationalExpense.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { spentAt: "desc" },
    });
    csv = toCsv(
      ["Tanggal", "Kategori", "Judul", "Nominal", "Dicatat Oleh", "Catatan"],
      rows.map((e) => [
        formatDateID(e.spentAt),
        e.category,
        e.title,
        e.amount,
        e.user.name,
        e.note || "-",
      ])
    );
    filename = "laporan-pengeluaran-operasional.csv";
  } else {
    const rows = await prisma.product.findMany({
      include: { category: { select: { name: true } } },
      orderBy: { name: "asc" },
    });
    csv = toCsv(
      ["Nama Produk", "SKU", "Barcode", "Kategori", "Satuan", "Harga Modal", "Harga Jual", "Stok", "Min Stok", "Status"],
      rows.map((p) => [
        p.name,
        p.sku || "-",
        p.barcode || "-",
        p.category.name,
        p.unit,
        p.costPrice,
        p.sellPrice,
        p.stock,
        p.minStock,
        p.isActive ? "Aktif" : "Nonaktif",
      ])
    );
    filename = "daftar-produk-stok.csv";
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
