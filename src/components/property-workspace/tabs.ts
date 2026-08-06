/**
 * The Property Workspace tab shell, per PRD §9 — order and copy match the
 * PRD's own table. `slug: ""` is the index route (Overview); every other
 * tab lives at /properties/[id]/<slug>.
 */
export interface PropertyTab {
  slug: string;
  label: string;
  /** PRD §9's "Contents" column — shown on placeholder tabs as what's coming. */
  description: string;
  /** Built fully in this prompt; everything else is an empty-state placeholder. */
  isBuilt: boolean;
}

export const PROPERTY_TABS: PropertyTab[] = [
  { slug: "", label: "Overview", description: "Snapshot: current cash flow, equity, key dates, photo header.", isBuilt: true },
  {
    slug: "financials",
    label: "Financials",
    description: "Live NOI/cash flow/cash-on-cash, updated as actuals are logged; actual-vs-underwritten variance view.",
    isBuilt: false,
  },
  {
    slug: "rent-roll",
    label: "Rent Roll",
    description: "Per-unit tenant name, lease term, rent amount, rent due day, payment status, last increase date.",
    isBuilt: false,
  },
  {
    slug: "maintenance",
    label: "Maintenance",
    description: "Logged repairs, vendor contact, cost, before/after photos, preventive maintenance schedule.",
    isBuilt: false,
  },
  {
    slug: "documents",
    label: "Documents",
    description: "Purchase agreement, mortgage commitment, insurance policy, inspection report, leases, receipts.",
    isBuilt: false,
  },
  {
    slug: "timeline",
    label: "Timeline",
    description: "Chronological event log: purchase, refinances, major repairs, tenant turnovers, valuation updates.",
    isBuilt: false,
  },
  { slug: "photos", label: "Photos", description: "Property and unit photo library.", isBuilt: false },
  { slug: "notes", label: "Notes", description: "Freeform investor notes.", isBuilt: false },
  {
    slug: "tasks",
    label: "Tasks",
    description: "To-dos tied to the property (renew insurance, schedule furnace service, send rent increase notice).",
    isBuilt: false,
  },
  {
    slug: "mortgage",
    label: "Mortgage",
    description: "Current lender, rate, term/renewal date, remaining amortization, live amortization schedule, payoff calculator.",
    isBuilt: true,
  },
  { slug: "insurance", label: "Insurance", description: "Policy details, renewal date, coverage summary.", isBuilt: false },
  { slug: "taxes", label: "Taxes", description: "Property tax history, assessment history, appeal tracking.", isBuilt: false },
  {
    slug: "analytics",
    label: "Analytics",
    description: "Property-specific version of the Deal Analyzer metrics, populated with actuals instead of projections.",
    isBuilt: false,
  },
];
