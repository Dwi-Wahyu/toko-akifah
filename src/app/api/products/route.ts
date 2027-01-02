import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { productSchema, safeValidate } from "@/lib/validators";
import { slugify } from "@/lib/format";
import { StockMovementType } from "@/generated/prisma/client";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const categoryId = searchParams.get("categoryId") || "";
  const activeOnly = searchParams.get("activeOnly") === "1";

  const products = await prisma.product.findMany({
    where: {
      ...(activeOnly ? { isActive: true } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { barcode: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { category: { select: { id: true, name: true, slug: true } } },
    orderBy: [{ createdAt: "desc" }],
  });

  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = safeValidate(productSchema, body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error || "Data produk tidak valid." },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.name);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const sku = parsed.data.sku?.trim() || null;
    const barcode = parsed.data.barcode?.trim() || null;

    if (sku) {
      const dup = await prisma.product.findUnique({ where: { sku } });
      if (dup) {
        return NextResponse.json({ error: "SKU sudah digunakan produk lain." }, { status: 409 });
      }
    }
    if (barcode) {
      const dup = await prisma.product.findUnique({ where: { barcode } });
      if (dup) {
        return NextResponse.json({ error: "Barcode sudah digunakan produk lain." }, { status: 409 });
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: parsed.data.name,
          slug,
          sku,
          barcode,
          categoryId: parsed.data.categoryId,
          unit: parsed.data.unit,
          costPrice: parsed.data.costPrice,
          sellPrice: parsed.data.sellPrice,
          stock: parsed.data.stock,
          minStock: parsed.data.minStock,
          imageUrl: parsed.data.imageUrl || null,
          description: parsed.data.description || null,
          isActive: parsed.data.isActive,
          showOnLanding: parsed.data.showOnLanding,
        },
        include: { category: { select: { id: true, name: true, slug: true } } },
      });

      if (created.stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: created.id,
            userId: auth.session.userId,
            type: StockMovementType.ADJUSTMENT,
            qtyChange: created.stock,
            balanceAfter: created.stock,
            note: "Stok awal produk baru",
          },
        });
      }

      return created;
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("Create product error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan produk." },
      { status: 500 }
    );
  }
}
