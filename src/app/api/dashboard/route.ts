import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { formatDateInputValue, parseDateEnd, parseDateStart } from "@/lib/format";

function dateKeyWita(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export async function GET(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const now = new Date();
  const defaultTo = formatDateInputValue(now);
  const defaultFrom = formatDateInputValue(new Date(now.getTime() - 6 * 86400000));

  const fromStr = searchParams.get("from") || defaultFrom;
  const toStr = searchParams.get("to") || defaultTo;
  const fromDate = parseDateStart(fromStr);
  const toDate = parseDateEnd(toStr);

  const [transactions, purchases, expenses, allProducts] = await Promise.all([
    prisma.transaction.findMany({
      where: { createdAt: { gte: fromDate, lte: toDate } },
      include: { items: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.stockPurchase.findMany({
      where: { purchasedAt: { gte: fromDate, lte: toDate } },
      orderBy: { purchasedAt: "asc" },
    }),
    prisma.operationalExpense.findMany({
      where: { spentAt: { gte: fromDate, lte: toDate } },
      orderBy: { spentAt: "asc" },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { name: true } } },
      orderBy: { stock: "asc" },
    }),
  ]);

  // Historical window for net profit line chart (last 6 months)
  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
  const [histTransactions, histExpenses] = await Promise.all([
    prisma.transaction.findMany({
      where: { createdAt: { gte: sixMonthsStart, lte: now } },
      select: { totalAmount: true, totalCost: true, createdAt: true },
    }),
    prisma.operationalExpense.findMany({
      where: { spentAt: { gte: sixMonthsStart, lte: now } },
      select: { amount: true, spentAt: true },
    }),
  ]);

  // Monthly net profit (last 6 months)
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const monthlyMap = new Map<string, { label: string; labaKotor: number; beban: number }>();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyMap.set(key, {
      label: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
      labaKotor: 0,
      beban: 0,
    });
  }
  for (const t of histTransactions) {
    const key = dateKeyWita(t.createdAt).slice(0, 7);
    const b = monthlyMap.get(key);
    if (b) b.labaKotor += t.totalAmount - t.totalCost;
  }
  for (const e of histExpenses) {
    const key = dateKeyWita(e.spentAt).slice(0, 7);
    const b = monthlyMap.get(key);
    if (b) b.beban += e.amount;
  }
  const netProfitMonthly = Array.from(monthlyMap.values()).map((b) => ({
    label: b.label,
    labaKotor: b.labaKotor,
    beban: b.beban,
    labaBersih: b.labaKotor - b.beban,
  }));

  // Weekly net profit (last 8 weeks)
  const weeklyBuckets: Array<{
    start: string;
    end: string;
    label: string;
    labaKotor: number;
    beban: number;
  }> = [];
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let w = 7; w >= 0; w -= 1) {
    const end = new Date(todayMidnight);
    end.setDate(todayMidnight.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const sKey = formatDateInputValue(start);
    const eKey = formatDateInputValue(end);
    weeklyBuckets.push({
      start: sKey,
      end: eKey,
      label: `${sKey.slice(8)}/${sKey.slice(5, 7)}`,
      labaKotor: 0,
      beban: 0,
    });
  }
  for (const t of histTransactions) {
    const dk = dateKeyWita(t.createdAt);
    const bucket = weeklyBuckets.find((b) => dk >= b.start && dk <= b.end);
    if (bucket) bucket.labaKotor += t.totalAmount - t.totalCost;
  }
  for (const e of histExpenses) {
    const dk = dateKeyWita(e.spentAt);
    const bucket = weeklyBuckets.find((b) => dk >= b.start && dk <= b.end);
    if (bucket) bucket.beban += e.amount;
  }
  const netProfitWeekly = weeklyBuckets.map((b) => ({
    label: b.label,
    labaKotor: b.labaKotor,
    beban: b.beban,
    labaBersih: b.labaKotor - b.beban,
  }));

  const revenue = transactions.reduce((s, t) => s + t.totalAmount, 0);
  const totalCost = transactions.reduce((s, t) => s + t.totalCost, 0);
  const grossProfit = revenue - totalCost;
  const totalPurchases = purchases.reduce((s, p) => s + p.totalAmount, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const netEstimate = grossProfit - totalExpenses;

  // Build daily series
  const dailyMap = new Map<
    string,
    { date: string; omzet: number; belanja: number; beban: number; laba: number }
  >();

  const cursor = new Date(`${fromStr}T00:00:00Z`);
  const endCursor = new Date(`${toStr}T00:00:00Z`);
  let guard = 0;
  while (cursor <= endCursor && guard < 180) {
    const key = cursor.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, omzet: 0, belanja: 0, beban: 0, laba: 0 });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    guard++;
  }

  for (const t of transactions) {
    const key = dateKeyWita(t.createdAt);
    const bucket = dailyMap.get(key) ?? {
      date: key,
      omzet: 0,
      belanja: 0,
      beban: 0,
      laba: 0,
    };
    bucket.omzet += t.totalAmount;
    bucket.laba += t.totalAmount - t.totalCost;
    dailyMap.set(key, bucket);
  }

  for (const p of purchases) {
    const key = dateKeyWita(p.purchasedAt);
    const bucket = dailyMap.get(key) ?? {
      date: key,
      omzet: 0,
      belanja: 0,
      beban: 0,
      laba: 0,
    };
    bucket.belanja += p.totalAmount;
    dailyMap.set(key, bucket);
  }

  for (const e of expenses) {
    const key = dateKeyWita(e.spentAt);
    const bucket = dailyMap.get(key) ?? {
      date: key,
      omzet: 0,
      belanja: 0,
      beban: 0,
      laba: 0,
    };
    bucket.beban += e.amount;
    dailyMap.set(key, bucket);
  }

  // Payment breakdown
  const paymentMap = new Map<string, { method: string; total: number; count: number }>();
  for (const t of transactions) {
    const cur = paymentMap.get(t.paymentMethod) ?? {
      method: t.paymentMethod,
      total: 0,
      count: 0,
    };
    cur.total += t.totalAmount;
    cur.count += 1;
    paymentMap.set(t.paymentMethod, cur);
  }

  // Top products
  const topMap = new Map<
    string,
    { productId: string; name: string; unit: string; qty: number; revenue: number }
  >();
  for (const t of transactions) {
    for (const it of t.items) {
      const cur = topMap.get(it.productId) ?? {
        productId: it.productId,
        name: it.productName,
        unit: it.unit,
        qty: 0,
        revenue: 0,
      };
      cur.qty += it.qty;
      cur.revenue += it.subtotal;
      topMap.set(it.productId, cur);
    }
  }
  const topProducts = Array.from(topMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  const lowStockProducts = allProducts
    .filter((p) => p.stock <= p.minStock)
    .slice(0, 8)
    .map((p) => ({
      id: p.id,
      name: p.name,
      categoryName: p.category.name,
      stock: p.stock,
      minStock: p.minStock,
      unit: p.unit,
    }));

  return NextResponse.json({
    range: { from: fromStr, to: toStr },
    summary: {
      revenue,
      totalCost,
      grossProfit,
      totalPurchases,
      totalExpenses,
      netEstimate,
      transactionCount: transactions.length,
      avgOrderValue:
        transactions.length > 0 ? Math.round(revenue / transactions.length) : 0,
      activeProducts: allProducts.length,
      lowStockCount: allProducts.filter((p) => p.stock <= p.minStock).length,
    },
    daily: Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
    netProfitWeekly,
    netProfitMonthly,
    paymentBreakdown: Array.from(paymentMap.values()),
    topProducts,
    lowStockProducts,
  });
}
