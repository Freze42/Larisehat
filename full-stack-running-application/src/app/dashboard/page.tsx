import { DashboardShell } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/dashboard-data";
import { ensureDemoData } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureDemoData();
  const user = await requireUser();
  const data = await getDashboardData(user.id);

  return <DashboardShell user={user} initialData={data} />;
}
