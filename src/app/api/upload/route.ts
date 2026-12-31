import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth";
import { isR2Configured, uploadToR2 } from "@/lib/r2";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const ALLOWED_FOLDERS = new Set(["products", "receipts", "store", "qris"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const auth = await requireApiSession();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!isR2Configured()) {
    return NextResponse.json(
      {
        error:
          "Cloudflare R2 belum dikonfigurasi pada environment variables (.env).",
      },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") || "products");
    const folder = (
      ALLOWED_FOLDERS.has(folderRaw) ? folderRaw : "products"
    ) as "products" | "receipts" | "store" | "qris";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Format gambar harus JPG, PNG, WebP, atau AVIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadToR2({
      buffer,
      contentType: file.type,
      folder,
    });

    return NextResponse.json(uploaded, { status: 201 });
  } catch (err) {
    console.error("Upload R2 error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah gambar ke Cloudflare R2." },
      { status: 500 }
    );
  }
}
