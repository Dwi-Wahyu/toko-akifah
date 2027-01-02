import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { categorySchema, safeValidate } from "@/lib/validators";
import { slugify } from "@/lib/format";

export async function GET() {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: { _count: { select: { products: true } } },
  });

  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = safeValidate(categorySchema, body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error || "Data kategori tidak valid." },
        { status: 400 }
      );
    }

    const slug = slugify(parsed.data.name);
    const exists = await prisma.category.findFirst({
      where: { OR: [{ name: parsed.data.name }, { slug }] },
    });
    if (exists) {
      return NextResponse.json(
        { error: "Kategori dengan nama ini sudah ada." },
        { status: 409 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        sortOrder: parsed.data.sortOrder,
      },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("Create category error:", err);
    return NextResponse.json(
      { error: "Gagal menambahkan kategori." },
      { status: 500 }
    );
  }
}
