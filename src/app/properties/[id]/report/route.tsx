import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { getPropertyForCurrentUser } from "@/lib/properties/get-property";
import { computeInvestmentReportMetrics } from "@/lib/reports/compute-investment-report-metrics";
import { InvestmentReportDocument } from "@/lib/reports/investment-report-document";

export const runtime = "nodejs"; // @react-pdf/renderer is not edge-compatible

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [user, property] = await Promise.all([getOrCreateUser(), getPropertyForCurrentUser(id)]);
  if (!user || !property) {
    // Same indistinguishable not-found-vs-not-yours convention as getPropertyForCurrentUser.
    return new NextResponse("Not found", { status: 404 });
  }

  const metrics = computeInvestmentReportMetrics(property);
  const showWatermark = user.subscriptionTier === "FREE";

  const buffer = await renderToBuffer(
    <InvestmentReportDocument property={property} metrics={metrics} showWatermark={showWatermark} generatedAt={new Date()} />
  );

  const filename = `dealstack-investment-report-${property.address.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`;

  // NextResponse's BodyInit type doesn't structurally accept Node's Buffer/Uint8Array<ArrayBufferLike>
  // (a known TS/DOM-lib generic-strictness mismatch, not a real runtime incompatibility — a Buffer
  // genuinely is valid Response body content in the Node runtime).
  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
