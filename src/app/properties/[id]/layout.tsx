import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getPropertyForCurrentUser } from "@/lib/properties/get-property";
import { TabNav } from "@/components/property-workspace/tab-nav";
import { PROPERTY_TYPE_OPTIONS } from "@/components/analyzer/types";

export default async function PropertyWorkspaceLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const property = await getPropertyForCurrentUser(id);
  if (!property) notFound();

  const propertyTypeLabel = PROPERTY_TYPE_OPTIONS.find((o) => o.value === property.propertyType)?.label ?? property.propertyType;

  return (
    <main className="flex flex-1 flex-col bg-navy-50">
      {/* Photo header placeholder — Photos tab (real upload/library) is a later prompt. */}
      <div className="flex h-28 items-end bg-navy-950 px-6 py-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-navy-200">
            {propertyTypeLabel} · {property.unitCount} unit{property.unitCount === 1 ? "" : "s"}
          </p>
          <h1 className="font-display text-2xl font-semibold text-navy-50">{property.address || "Untitled property"}</h1>
        </div>
      </div>

      <TabNav propertyId={property.id} />

      <div className="flex-1">{children}</div>
    </main>
  );
}
