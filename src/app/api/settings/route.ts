import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { settingsSchema } from "@/lib/validators";
import { getStoreSettings } from "@/lib/settings";
import { formatOpeningHours, normalizeWaPhone } from "@/lib/format";

export async function GET() {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const settings = await getStoreSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const auth = await requireApiSession(["OWNER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data pengaturan tidak valid." },
        { status: 400 }
      );
    }

    const openingHours = formatOpeningHours(
      parsed.data.openingTime,
      parsed.data.closingTime
    );

    const payload = {
      ...parsed.data,
      openingHours,
      whatsappNumber: normalizeWaPhone(parsed.data.whatsappNumber),
      heroImageUrl: parsed.data.heroImageUrl || null,
      qrisString: parsed.data.qrisString?.trim() || null,
      qrisImageUrl: parsed.data.qrisImageUrl || null,
      bankInfo: parsed.data.bankInfo || null,
    };

    const settings = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: payload,
      create: {
        id: "default",
        ...payload,
      },
    });

    return NextResponse.json({ settings });
  } catch (err) {
    console.error("Update settings error:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan pengaturan toko." },
      { status: 500 }
    );
  }
}
