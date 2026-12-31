import React from "react";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OpnameClient } from "@/components/admin/OpnameClient";

export const dynamic = "force-dynamic";

export default async function OpnamePage() {
  await requireSession(["OWNER"]);

  const [categories, products, opnames, movements] = await Promise.all([
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { name: true } } },
      orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    }),
    prisma.stockOpname.findMany({
      include: {
        user: { select: { name: true } },
        category: { select: { name: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.stockMovement.findMany({
      include: {
        product: { select: { name: true, unit: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 150,
    }),
  ]);

  return (
    <OpnameClient
      categories={categories}
      initialProducts={products.map((p) => ({
        id: p.id,
        name: p.name,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        unit: p.unit,
        stock: p.stock,
        costPrice: p.costPrice,
      }))}
      initialOpnames={opnames.map((o) => ({
        id: o.id,
        opnameNo: o.opnameNo,
        userName: o.user.name,
        categoryName: o.category?.name || null,
        note: o.note,
        itemCount: o.itemCount,
        totalDiffQty: o.totalDiffQty,
        totalDiffValue: o.totalDiffValue,
        createdAt: o.createdAt.toISOString(),
        items: o.items,
      }))}
      initialMovements={movements.map((m) => ({
        id: m.id,
        productName: m.product.name,
        unit: m.product.unit,
        userName: m.user?.name || null,
        type: m.type,
        qtyChange: m.qtyChange,
        balanceAfter: m.balanceAfter,
        referenceNo: m.referenceNo,
        note: m.note,
        createdAt: m.createdAt.toISOString(),
      }))}
    />
  );
}
