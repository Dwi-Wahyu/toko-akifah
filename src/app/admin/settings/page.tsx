import React from "react";
import { requireSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { SettingsClient } from "@/components/admin/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await requireSession(["OWNER"]);
  const [settings, users] = await Promise.all([
    getStoreSettings(),
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  return (
    <SettingsClient
      currentUserId={session.userId}
      initialSettings={{
        storeName: settings.storeName,
        tagline: settings.tagline,
        address: settings.address,
        regency: settings.regency,
        province: settings.province,
        latitude: settings.latitude,
        longitude: settings.longitude,
        whatsappNumber: settings.whatsappNumber,
        openingTime: settings.openingTime,
        closingTime: settings.closingTime,
        openingHours: settings.openingHours,
        heroImageUrl: settings.heroImageUrl,
        qrisString: settings.qrisString,
        qrisImageUrl: settings.qrisImageUrl,
        bankInfo: settings.bankInfo,
        receiptFooter: settings.receiptFooter,
        lowStockThreshold: settings.lowStockThreshold,
      }}
      initialUsers={users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt.toISOString(),
      }))}
    />
  );
}
