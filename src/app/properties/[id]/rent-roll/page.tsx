import { notFound } from "next/navigation";
import { getPropertyForCurrentUser } from "@/lib/properties/get-property";
import { getRentRollForCurrentUser } from "@/lib/properties/get-rent-roll";
import { RentRollBoard } from "@/components/rent-roll/rent-roll-board";

export default async function RentRollPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await getPropertyForCurrentUser(id);
  if (!property) notFound();

  const units = await getRentRollForCurrentUser(id);

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <RentRollBoard propertyId={id} units={units} />
    </div>
  );
}
