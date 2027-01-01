import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { parseDateEnd, parseDateStart } from "@/lib/format";

/**
 * Single batched snapshot endpoint for offline IndexedDB sync.
 * Runs queries sequentially to keep concurrent DB connections to 1 on serverless.
 */
export async function GET() {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const isOwner = auth.session.role === "OWNER";

    const settings = await getStoreSettings();

    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { products: true } } },
    });

    const products = await prisma.product.findMany({
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: [{ name: "asc" }],
    });

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const transactions = await prisma.transaction.findMany({
      where: isOwner
        ? undefined
        : {
            createdAt: {
              gte: parseDateStart(todayStr),
              lte: parseDateEnd(todayStr),
            },
          },
      include: {
        cashier: { select: { id: true, name: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    let purchases: unknown[] | undefined;
    let expenses: unknown[] | undefined;
    let opname: { opnames: unknown[]; movements: unknown[] } | undefined;

    if (isOwner) {
      purchases = await prisma.stockPurchase.findMany({
        include: {
          user: { select: { id: true, name: true } },
          items: true,
        },
        orderBy: { purchasedAt: "desc" },
        take: 150,
      });

      expenses = await prisma.operationalExpense.findMany({
        include: { user: { select: { id: true, name: true } } },
        orderBy: { spentAt: "desc" },
        take: 200,
      });

      const opnames = await prisma.stockOpname.findMany({
        include: {
          user: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          items: true,
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      });

      const movements = await prisma.stockMovement.findMany({
        include: {
          product: { select: { id: true, name: true, unit: true } },
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      });

      opname = { opnames, movements };
    }

    return NextResponse.json({
      settings,
      categories,
      products,
      transactions,
      ...(isOwner ? { purchases, expenses, opname } : {}),
    });
  } catch (err) {
    console.error("Sync snapshot error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil snapshot data sinkronisasi." },
      { status: 500 }
    );
  }
}
