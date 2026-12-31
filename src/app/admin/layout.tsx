import React from "react";
import { requireSession } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();
  const settings = await getStoreSettings();

  return (
    <AdminShell user={session} storeName={settings.storeName}>
      {children}
    </AdminShell>
  );
}
