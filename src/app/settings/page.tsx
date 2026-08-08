import Link from "next/link";
import { getOrCreateUser } from "@/lib/get-or-create-user";
import { FREE_TIER_PROPERTY_CAP } from "@/lib/billing/constants";
import { UpgradeForm } from "@/app/billing/upgrade-form";
import { ManageBillingForm } from "@/app/billing/manage-billing-form";
import { PreferencesForm } from "@/components/settings/preferences-form";

export default async function SettingsPage() {
  const user = await getOrCreateUser();
  const isPro = user !== null && user.subscriptionTier !== "FREE";

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <p className="font-mono text-xs uppercase tracking-widest text-navy-500">Settings</p>
      <h1 className="font-display text-2xl font-semibold text-navy-950">Settings</h1>

      <section className="mt-6 rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Billing</h2>
        <p className="mt-1 text-sm text-navy-700">
          You&apos;re on the {isPro ? "Pro" : "Free"} plan
          {!isPro && ` (up to ${FREE_TIER_PROPERTY_CAP} owned propert${FREE_TIER_PROPERTY_CAP === 1 ? "y" : "ies"})`}.
        </p>
        <div className="mt-3">{isPro ? <ManageBillingForm /> : <UpgradeForm />}</div>
        <Link href="/billing" className="mt-3 inline-block text-xs font-medium text-navy-500 hover:text-gold-600">
          View plan details →
        </Link>
      </section>

      <section className="mt-6 rounded-lg border border-navy-200 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy-950">Preferences</h2>
        <p className="mt-1 text-xs text-navy-500">Default currency and unit system for your portfolio.</p>
        <div className="mt-3">
          <PreferencesForm defaultCurrency={user?.currency ?? "CAD"} defaultUnitSystem={user?.unitSystem ?? "IMPERIAL"} />
        </div>
      </section>
    </div>
  );
}
