import { requireStoreContext } from "@/features/authentication/queries";
import {
  getStoreAnalytics,
  type DateRangePreset,
} from "@/features/analytics/queries";
import { AnalyticsClient } from "@/components/analytics/analytics-client";

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; start?: string; end?: string }>;
}) {
  const ctx = await requireStoreContext();
  const params = await searchParams;
  const validPresets: DateRangePreset[] = [
    "today",
    "yesterday",
    "last7",
    "last30",
    "thisMonth",
    "prevMonth",
    "custom",
  ];
  const preset: DateRangePreset = validPresets.includes(
    params.range as DateRangePreset
  )
    ? (params.range as DateRangePreset)
    : "last30";

  const analytics = await getStoreAnalytics(
    ctx.store.id,
    preset,
    params.start,
    params.end
  );

  return (
    <AnalyticsClient
      analytics={analytics}
      preset={preset}
      customStart={params.start}
      customEnd={params.end}
      currencySymbol={ctx.settings.currency_symbol}
    />
  );
}
