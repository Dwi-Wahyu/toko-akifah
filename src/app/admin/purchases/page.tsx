import React from "react";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PurchasesClient } from "@/components/admin/PurchasesClient";

export const dynamic = "force-dynamic";

export default async function PurchasesPage() {
  await requireSession(["OWNER"]);

  const [products, purchases, expenses] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true, costPrice: true, stock: true },
    }),
    prisma.stockPurchase.findMany({
      include: {
        user: { select: { name: true } },
        items: true,
      },
      orderBy: { purchasedAt: "desc" },
      take: 150,
    }),
    prisma.operationalExpense.findMany({
      include: { user: { select: { name: true } } },
      orderBy: { spentAt: "desc" },
      take: 200,
    }),
  ]);

  return (
    <PurchasesClient
      products={products}
      initialPurchases={purchases.map((p) => ({
        id: p.id,
        purchaseNo: p.purchaseNo,
        supplierName: p.supplierName,
        totalAmount: p.totalAmount,
        note: p.note,
        receiptImageUrl: p.receiptImageUrl,
        purchasedAt: p.purchasedAt.toISOString(),
        userName: p.user.name,
        items: p.items,
      }))}
      initialExpenses={expenses.map((e) => ({
        id: e.id,
        category: e.category,
        title: e.title,
        amount: e.amount,
        note: e.note,
        receiptImageUrl: e.receiptImageUrl,
        spentAt: e.spentAt.toISOString(),
        userName: e.user.name,
      }))}
    />
  );
}
