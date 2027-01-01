import { requireStoreContext } from "@/features/authentication/queries";
import { getStoreAnalytics } from "@/features/analytics/queries";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export default async function DashboardPage() {
  const ctx = await requireStoreContext();
  const analytics = await getStoreAnalytics(ctx.store.id, "last30");

  return (
    <DashboardClient
      analytics={analytics}
      currencySymbol={ctx.settings.currency_symbol}
      storeName={ctx.store.name}
    />
  );
}
