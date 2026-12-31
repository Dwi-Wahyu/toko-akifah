import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { expenseCreateSchema } from "@/lib/validators";

export async function GET() {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const expenses = await prisma.operationalExpense.findMany({
    include: { user: { select: { id: true, name: true } } },
    orderBy: { spentAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ expenses });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = expenseCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pengeluaran tidak valid." },
        { status: 400 }
      );
    }

    const spentAt = parsed.data.spentAt
      ? new Date(`${parsed.data.spentAt}T12:00:00+08:00`)
      : new Date();

    const expense = await prisma.operationalExpense.create({
      data: {
        userId: auth.session.userId,
        category: parsed.data.category,
        title: parsed.data.title,
        amount: parsed.data.amount,
        note: parsed.data.note || null,
        receiptImageUrl: parsed.data.receiptImageUrl || null,
        spentAt,
      },
      include: { user: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    console.error("Create expense error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengeluaran operasional." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID tidak ditemukan." }, { status: 400 });
  }

  await prisma.operationalExpense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
