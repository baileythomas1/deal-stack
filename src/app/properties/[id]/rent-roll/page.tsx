import { EmptyStateTab } from "@/components/property-workspace/empty-state-tab";
import { PROPERTY_TABS } from "@/components/property-workspace/tabs";

const tab = PROPERTY_TABS.find((t) => t.slug === "rent-roll")!;

export default function RentRollPage() {
  return <EmptyStateTab label={tab.label} description={tab.description} />;
}
