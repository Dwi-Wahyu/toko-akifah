import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { transactionCreateSchema } from "@/lib/validators";
import { makeDocNo, parseDateEnd, parseDateStart } from "@/lib/format";
import { PaymentMethod, StockMovementType } from "@/generated/prisma/client";

export async function GET(req: Request) {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const paymentMethod = searchParams.get("paymentMethod") || "";
  const q = (searchParams.get("q") || "").trim();

  // Kasir hanya melihat riwayat transaksi hari ini secara default
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const fromDate =
    auth.session.role === "KASIR"
      ? parseDateStart(todayStr)
      : from
        ? parseDateStart(from)
        : undefined;
  const toDate =
    auth.session.role === "KASIR"
      ? parseDateEnd(todayStr)
      : to
        ? parseDateEnd(to)
        : undefined;

  const transactions = await prisma.transaction.findMany({
    where: {
      ...(fromDate || toDate
        ? {
            createdAt: {
              ...(fromDate ? { gte: fromDate } : {}),
              ...(toDate ? { lte: toDate } : {}),
            },
          }
        : {}),
      ...(paymentMethod && ["CASH", "QRIS", "TRANSFER"].includes(paymentMethod)
        ? { paymentMethod: paymentMethod as PaymentMethod }
        : {}),
      ...(q
        ? {
            OR: [
              { invoiceNo: { contains: q, mode: "insensitive" } },
              { customerName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      cashier: { select: { id: true, name: true } },
      items: true,
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ transactions });
}

export async function POST(req: Request) {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = transactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data transaksi tidak valid." },
        { status: 400 }
      );
    }

    // Aggregate duplicate productIds if any
    const qtyByProduct = new Map<string, number>();
    for (const item of parsed.data.items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.qty);
    }
    const requestedIds = Array.from(qtyByProduct.keys());

    const result = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: requestedIds }, isActive: true },
      });

      if (products.length !== requestedIds.length) {
        throw new Error("Salah satu produk tidak ditemukan atau tidak aktif.");
      }

      const productMap = new Map(products.map((p) => [p.id, p]));
      let totalAmount = 0;
      let totalCost = 0;

      const itemsData = requestedIds.map((productId) => {
        const product = productMap.get(productId)!;
        const qty = qtyByProduct.get(productId)!;
        if (product.stock < qty) {
          throw new Error(
            `Stok "${product.name}" tidak cukup (tersisa ${product.stock} ${product.unit}).`
          );
        }
        const subtotal = product.sellPrice * qty;
        totalAmount += subtotal;
        totalCost += product.costPrice * qty;
        return {
          productId: product.id,
          productName: product.name,
          unit: product.unit,
          qty,
          unitPrice: product.sellPrice,
          costPrice: product.costPrice,
          subtotal,
          newStock: product.stock - qty,
        };
      });

      const paidAmount =
        parsed.data.paymentMethod === "CASH" ? parsed.data.paidAmount : totalAmount;
      if (parsed.data.paymentMethod === "CASH" && paidAmount < totalAmount) {
        throw new Error("Nominal pembayaran tunai kurang dari total belanja.");
      }
      const changeAmount =
        parsed.data.paymentMethod === "CASH" ? paidAmount - totalAmount : 0;

      const invoiceNo = makeDocNo("AKF");

      const transaction = await tx.transaction.create({
        data: {
          invoiceNo,
          cashierId: auth.session.userId,
          customerName: parsed.data.customerName || null,
          customerPhone: parsed.data.customerPhone || null,
          paymentMethod: parsed.data.paymentMethod,
          totalAmount,
          totalCost,
          paidAmount,
          changeAmount,
          note: parsed.data.note || null,
          items: {
            create: itemsData.map((it) => ({
              productId: it.productId,
              productName: it.productName,
              unit: it.unit,
              qty: it.qty,
              unitPrice: it.unitPrice,
              costPrice: it.costPrice,
              subtotal: it.subtotal,
            })),
          },
        },
        include: {
          cashier: { select: { id: true, name: true } },
          items: true,
        },
      });

      for (const it of itemsData) {
        await tx.product.update({
          where: { id: it.productId },
          data: { stock: { decrement: it.qty } },
        });
        await tx.stockMovement.create({
          data: {
            productId: it.productId,
            userId: auth.session.userId,
            type: StockMovementType.SALE,
            qtyChange: -it.qty,
            balanceAfter: it.newStock,
            referenceNo: invoiceNo,
            note: `Penjualan kasir ${invoiceNo}`,
          },
        });
      }

      return transaction;
    });

    return NextResponse.json({ transaction: result }, { status: 201 });
  } catch (err) {
    console.error("Create transaction error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Gagal menyimpan transaksi.",
      },
      { status: 400 }
    );
  }
}
