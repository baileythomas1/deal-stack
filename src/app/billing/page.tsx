import { getOrCreateUser } from "@/lib/get-or-create-user";
import { FREE_TIER_PROPERTY_CAP } from "@/lib/billing/constants";
import { UpgradeForm } from "./upgrade-form";
import { ManageBillingForm } from "./manage-billing-form";

export default async function BillingPage() {
  const user = await getOrCreateUser();
  const isPro = user !== null && user.subscriptionTier !== "FREE";

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Billing</p>
      <h1 className="font-display text-2xl font-semibold text-navy-950">Plans</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={`rounded-lg border p-5 ${isPro ? "border-navy-200 bg-white" : "border-gold-500 bg-gold-100"}`}>
          <h2 className="font-display text-lg font-semibold text-navy-950">Free</h2>
          <p className="mt-1 text-2xl font-semibold text-navy-950">$0</p>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-navy-700">
            <li>Unlimited Deal Analyzer sessions</li>
            <li>
              Up to {FREE_TIER_PROPERTY_CAP} owned propert{FREE_TIER_PROPERTY_CAP === 1 ? "y" : "ies"}
            </li>
            <li>Investment Report PDF exports (watermarked)</li>
          </ul>
          {!isPro && <p className="mt-4 text-xs font-medium text-navy-500">Your current plan</p>}
        </div>

        <div className={`rounded-lg border p-5 ${isPro ? "border-gold-500 bg-gold-100" : "border-navy-200 bg-white"}`}>
          <h2 className="font-display text-lg font-semibold text-navy-950">Pro</h2>
          <p className="mt-1 text-2xl font-semibold text-navy-950">$29 CAD/mo</p>
          <ul className="mt-3 flex flex-col gap-1.5 text-sm text-navy-700">
            <li>Unlimited Deal Analyzer sessions</li>
            <li>Unlimited owned properties</li>
            <li>Investment Report PDF exports (watermark-free)</li>
          </ul>
          {isPro && <p className="mt-4 text-xs font-medium text-navy-500">Your current plan</p>}
        </div>
      </div>

      <div className="mt-6">{isPro ? <ManageBillingForm /> : <UpgradeForm />}</div>
    </div>
  );
}
