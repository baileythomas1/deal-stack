import { EmptyStateTab } from "@/components/property-workspace/empty-state-tab";
import { PROPERTY_TABS } from "@/components/property-workspace/tabs";

const tab = PROPERTY_TABS.find((t) => t.slug === "maintenance")!;

export default function MaintenancePage() {
  return <EmptyStateTab label={tab.label} description={tab.description} />;
}
