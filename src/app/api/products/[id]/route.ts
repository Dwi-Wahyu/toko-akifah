import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { productSchema } from "@/lib/validators";
import { StockMovementType } from "@/generated/prisma/client";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;

  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data produk tidak valid." },
        { status: 400 }
      );
    }

    const current = await prisma.product.findUnique({ where: { id } });
    if (!current) {
      return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    }

    const sku = parsed.data.sku?.trim() || null;
    const barcode = parsed.data.barcode?.trim() || null;

    if (sku && sku !== current.sku) {
      const dup = await prisma.product.findUnique({ where: { sku } });
      if (dup) {
        return NextResponse.json({ error: "SKU sudah digunakan produk lain." }, { status: 409 });
      }
    }
    if (barcode && barcode !== current.barcode) {
      const dup = await prisma.product.findUnique({ where: { barcode } });
      if (dup) {
        return NextResponse.json({ error: "Barcode sudah digunakan produk lain." }, { status: 409 });
      }
    }

    const product = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: {
          name: parsed.data.name,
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

      const diff = updated.stock - current.stock;
      if (diff !== 0) {
        await tx.stockMovement.create({
          data: {
            productId: updated.id,
            userId: auth.session.userId,
            type: StockMovementType.ADJUSTMENT,
            qtyChange: diff,
            balanceAfter: updated.stock,
            note: "Penyesuaian manual dari halaman produk",
          },
        });
      }

      return updated;
    });

    return NextResponse.json({ product });
  } catch (err) {
    console.error("Update product error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui produk." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { id } = await context.params;

  try {
    const used = await prisma.transactionItem.count({ where: { productId: id } });
    if (used > 0) {
      await prisma.product.update({
        where: { id },
        data: { isActive: false, showOnLanding: false },
      });
      return NextResponse.json({
        ok: true,
        archived: true,
        message: "Produk memiliki riwayat transaksi, jadi dinonaktifkan agar laporan tetap akurat.",
      });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true, archived: false });
  } catch (err) {
    console.error("Delete product error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus produk." },
      { status: 500 }
    );
  }
}
