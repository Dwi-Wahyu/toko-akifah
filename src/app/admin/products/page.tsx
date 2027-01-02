import React from "react";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ProductsClient } from "@/components/admin/ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const session = await requireSession();
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      include: { category: { select: { name: true } } },
      orderBy: [{ createdAt: "desc" }],
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return (
    <ProductsClient
      isOwner={session.role === "OWNER"}
      categories={categories}
      initialProducts={products.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        barcode: p.barcode,
        categoryId: p.categoryId,
        categoryName: p.category.name,
        unit: p.unit,
        costPrice: p.costPrice,
        sellPrice: p.sellPrice,
        stock: p.stock,
        minStock: p.minStock,
        imageUrl: p.imageUrl,
        description: p.description,
        isActive: p.isActive,
        showOnLanding: p.showOnLanding,
      }))}
    />
  );
}
