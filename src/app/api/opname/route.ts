import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { opnameCreateSchema } from "@/lib/validators";
import { makeDocNo } from "@/lib/format";
import { StockMovementType } from "@/generated/prisma/client";

export async function GET() {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [opnames, movements] = await Promise.all([
    prisma.stockOpname.findMany({
      include: {
        user: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.stockMovement.findMany({
      include: {
        product: { select: { id: true, name: true, unit: true } },
        user: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  return NextResponse.json({ opnames, movements });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = opnameCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data stok opname tidak valid." },
        { status: 400 }
      );
    }

    const ids = parsed.data.items.map((i) => i.productId);

    const opname = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: ids } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));
      const opnameNo = makeDocNo("OPN");

      const lineItems = parsed.data.items
        .map((item) => {
          const product = productMap.get(item.productId);
          if (!product) return null;
          const diffQty = item.actualStock - product.stock;
          return {
            productId: product.id,
            productName: product.name,
            unit: product.unit,
            systemStock: product.stock,
            actualStock: item.actualStock,
            diffQty,
            unitCost: product.costPrice,
            reason: item.reason?.trim() || null,
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      if (lineItems.length === 0) {
        throw new Error("Tidak ada produk valid untuk stok opname.");
      }

      const totalDiffQty = lineItems.reduce((sum, i) => sum + i.diffQty, 0);
      const totalDiffValue = lineItems.reduce(
        (sum, i) => sum + i.diffQty * i.unitCost,
        0
      );

      const created = await tx.stockOpname.create({
        data: {
          opnameNo,
          userId: auth.session.userId,
          categoryId: parsed.data.categoryId || null,
          note: parsed.data.note || null,
          itemCount: lineItems.length,
          totalDiffQty,
          totalDiffValue,
          items: { create: lineItems },
        },
        include: {
          user: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          items: true,
        },
      });

      for (const item of lineItems) {
        if (item.diffQty === 0) continue;
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: item.actualStock },
        });
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            userId: auth.session.userId,
            type: StockMovementType.OPNAME,
            qtyChange: item.diffQty,
            balanceAfter: item.actualStock,
            referenceNo: opnameNo,
            note: item.reason || `Penyesuaian stok opname ${opnameNo}`,
          },
        });
      }

      return created;
    });

    return NextResponse.json({ opname }, { status: 201 });
  } catch (err) {
    console.error("Create opname error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan stok opname.",
      },
      { status: 400 }
    );
  }
}
