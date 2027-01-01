import { requireStoreContext } from "@/features/authentication/queries";
import { SettingsClient } from "@/components/layout/settings-client";

export default async function SettingsPage() {
  const ctx = await requireStoreContext();
  return <SettingsClient storeContext={ctx} />;
}
