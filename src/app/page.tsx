import React from "react";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import {
  StorefrontClient,
  type PublicCategory,
  type PublicProduct,
} from "@/components/storefront/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getStoreSettings();

  let categories: PublicCategory[] = [];
  let products: PublicProduct[] = [];

  try {
    const [dbCats, dbProducts] = await Promise.all([
      prisma.category.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, name: true, slug: true, description: true },
      }),
      prisma.product.findMany({
        where: { isActive: true, showOnLanding: true },
        include: { category: { select: { name: true } } },
        orderBy: [{ name: "asc" }],
      }),
    ]);

    categories = dbCats;
    products = dbProducts.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      categoryId: p.categoryId,
      categoryName: p.category.name,
      unit: p.unit,
      sellPrice: p.sellPrice,
      stock: p.stock,
      minStock: p.minStock,
      imageUrl: p.imageUrl,
      description: p.description,
    }));
  } catch {
    // Graceful empty catalog before DATABASE_URL is connected & seeded
  }

  return (
    <StorefrontClient
      settings={{
        storeName: settings.storeName,
        tagline: settings.tagline,
        address: settings.address,
        regency: settings.regency,
        province: settings.province,
        latitude: settings.latitude,
        longitude: settings.longitude,
        whatsappNumber: settings.whatsappNumber,
        openingHours: settings.openingHours,
        heroImageUrl: settings.heroImageUrl,
      }}
      categories={categories}
      products={products}
    />
  );
}
