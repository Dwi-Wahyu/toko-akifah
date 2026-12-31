import { prisma } from "./prisma";

export const DEFAULT_STORE_SETTINGS = {
  id: "default",
  storeName: "TOKO AKIFAH",
  tagline: "Kebutuhan harian lengkap dan rapi untuk warga Desa Tonrong Rijang.",
  address: "Desa Tonrong Rijang, Kec. Baranti",
  regency: "Kab. Sidenreng Rappang",
  province: "Sulawesi Selatan",
  latitude: -3.8094139616844966,
  longitude: 119.76916398601881,
  whatsappNumber: "6281234567890",
  openingTime: "07:00",
  closingTime: "21:00",
  openingHours: "Setiap hari, 07.00 – 21.00 WITA",
  heroImageUrl: "/images/hero-store.jpg",
  qrisString: null as string | null,
  qrisImageUrl: null as string | null,
  bankInfo: "Transfer Bank — silakan atur nomor rekening di menu Pengaturan Toko.",
  receiptFooter: "Terima kasih sudah berbelanja di TOKO AKIFAH.",
  lowStockThreshold: 5,
};

export async function getStoreSettings() {
  try {
    const settings = await prisma.storeSetting.findUnique({
      where: { id: "default" },
    });
    return settings ?? DEFAULT_STORE_SETTINGS;
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}
