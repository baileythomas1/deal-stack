/** Free tier: max owned properties before a user must upgrade to Pro. */
export const FREE_TIER_PROPERTY_CAP = 1;

/**
 * Exact string, not a custom Error subclass: a thrown Error's subclass
 * identity doesn't survive the Server Action serialization boundary, only
 * `.message` does — `ConvertToOwnedButton` matches against this constant to
 * distinguish the property-count gate from any other failure. Deliberately
 * NOT exported from convert-to-property.ts itself: a `"use server"` file's
 * exports may only be async functions, so a plain string constant there
 * breaks the whole module's client-importability.
 */
export const PROPERTY_LIMIT_ERROR_MESSAGE = "You've reached the Free plan's 1-property limit. Upgrade to Pro to add more properties.";

/** Stripe Price id for the "DealStack Pro" recurring subscription — set after creating the Product/Price in the Stripe Dashboard. */
export const PRO_MONTHLY_PRICE_ID = process.env.STRIPE_PRO_PRICE_ID!;
