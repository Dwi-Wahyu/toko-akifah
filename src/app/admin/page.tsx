import React from "react";
import { requireSession } from "@/lib/auth";
import { DashboardClient } from "@/components/admin/DashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireSession(["OWNER"]);
  return <DashboardClient />;
}
