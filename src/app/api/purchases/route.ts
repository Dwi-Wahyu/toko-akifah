import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { purchaseCreateSchema } from "@/lib/validators";
import { makeDocNo } from "@/lib/format";
import { StockMovementType } from "@/generated/prisma/client";

export async function GET() {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const purchases = await prisma.stockPurchase.findMany({
    include: {
      user: { select: { id: true, name: true } },
      items: true,
    },
    orderBy: { purchasedAt: "desc" },
    take: 150,
  });

  return NextResponse.json({ purchases });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = purchaseCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data belanja stok tidak valid." },
        { status: 400 }
      );
    }

    const purchasedAt = parsed.data.purchasedAt
      ? new Date(`${parsed.data.purchasedAt}T12:00:00+08:00`)
      : new Date();

    const productIds = Array.from(new Set(parsed.data.items.map((i) => i.productId)));

    const purchase = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      if (products.length !== productIds.length) {
        throw new Error("Salah satu produk tidak ditemukan.");
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      const purchaseNo = makeDocNo("BLJ");

      const lineItems = parsed.data.items.map((item) => {
        const product = productMap.get(item.productId)!;
        const subtotal = item.qty * item.unitCost;
        return {
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          qty: item.qty,
          unitCost: item.unitCost,
          subtotal,
        };
      });

      const totalAmount = lineItems.reduce((sum, item) => sum + item.subtotal, 0);

      const created = await tx.stockPurchase.create({
        data: {
          purchaseNo,
          userId: auth.session.userId,
          supplierName: parsed.data.supplierName || null,
          totalAmount,
          note: parsed.data.note || null,
          receiptImageUrl: parsed.data.receiptImageUrl || null,
          purchasedAt,
          items: { create: lineItems },
        },
        include: {
          user: { select: { id: true, name: true } },
          items: true,
        },
      });

      // Moving average HPP update per product
      const runningStock = new Map(products.map((p) => [p.id, p.stock]));
      const runningCost = new Map(products.map((p) => [p.id, p.costPrice]));

      for (const item of lineItems) {
        const oldStock = Math.max(0, runningStock.get(item.productId) || 0);
        const oldCost = runningCost.get(item.productId) || 0;
        const newStock = oldStock + item.qty;
        const newAvgCost =
          newStock > 0
            ? Math.round((oldStock * oldCost + item.qty * item.unitCost) / newStock)
            : item.unitCost;

        runningStock.set(item.productId, newStock);
        runningCost.set(item.productId, newAvgCost);

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: newStock, costPrice: newAvgCost },
        });

        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            userId: auth.session.userId,
            type: StockMovementType.PURCHASE,
            qtyChange: item.qty,
            balanceAfter: newStock,
            referenceNo: purchaseNo,
            note: parsed.data.supplierName
              ? `Belanja dari ${parsed.data.supplierName}`
              : `Belanja stok ${purchaseNo}`,
          },
        });
      }

      return created;
    });

    return NextResponse.json({ purchase }, { status: 201 });
  } catch (err) {
    console.error("Create purchase error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan belanja stok.",
      },
      { status: 400 }
    );
  }
}
