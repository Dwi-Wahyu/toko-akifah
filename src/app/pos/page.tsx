import React from "react";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";
import { PosClient } from "@/components/pos/PosClient";

export const dynamic = "force-dynamic";

export default async function PosPage() {
  const session = await requireSession();
  const settings = await getStoreSettings();

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: { select: { name: true } } },
      orderBy: [{ name: "asc" }],
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    }),
  ]);

  return (
    <AdminShell user={session} storeName={settings.storeName}>
      <PosClient
        initialProducts={products.map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          barcode: p.barcode,
          categoryId: p.categoryId,
          categoryName: p.category.name,
          unit: p.unit,
          sellPrice: p.sellPrice,
          stock: p.stock,
          minStock: p.minStock,
          imageUrl: p.imageUrl,
        }))}
        categories={categories}
        settings={{
          storeName: settings.storeName,
          address: settings.address,
          receiptFooter: settings.receiptFooter,
          qrisString: settings.qrisString,
          qrisImageUrl: settings.qrisImageUrl,
          bankInfo: settings.bankInfo,
        }}
      />
    </AdminShell>
  );
}
