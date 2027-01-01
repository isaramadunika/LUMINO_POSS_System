import { requireStoreContext } from "@/features/authentication/queries";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeContext = await requireStoreContext();

  return <DashboardShell storeContext={storeContext}>{children}</DashboardShell>;
}
