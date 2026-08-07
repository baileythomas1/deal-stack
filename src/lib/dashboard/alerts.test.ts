import { describe, expect, it } from "vitest";
import { computeAlertsForProperty, computeDashboardAlerts } from "./alerts";
import { makeLease, makeMortgage, makeProperty, makeUnit } from "./test-fixtures";

const ASOF = new Date("2026-01-01");

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/** Mirrors `addMonths` from mortgage-dates.ts (calendar-based, not a 30-day approximation) — used to derive a mortgage `startDate` that produces an exact target renewal date. */
function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

describe("computeAlertsForProperty", () => {
  it("returns no alerts for a clean property with no mortgage, no units", () => {
    expect(computeAlertsForProperty(makeProperty(), ASOF)).toEqual([]);
  });

  it("flags a mortgage past its maturity date", () => {
    const property = makeProperty({
      currentMortgage: makeMortgage({ startDate: new Date("2010-01-01"), termMonths: 12, amortizationMonths: 300 }),
    });
    const alerts = computeAlertsForProperty(property, ASOF);
    expect(alerts).toContainEqual(expect.objectContaining({ kind: "mortgage_past_maturity", priority: 0, severity: "warning" }));
  });

  it("flags a mortgage renewing within the 90-day window, but not one renewing at 91 days", () => {
    const termMonths = 60;
    const within = makeProperty({
      id: "p-within",
      currentMortgage: makeMortgage({
        id: "m-within",
        startDate: addMonths(addDays(ASOF, 90), -termMonths),
        termMonths,
        amortizationMonths: 300,
      }),
    });
    const at91 = makeProperty({
      id: "p-91",
      currentMortgage: makeMortgage({
        id: "m-91",
        startDate: addMonths(addDays(ASOF, 91), -termMonths),
        termMonths,
        amortizationMonths: 300,
      }),
    });

    const withinAlerts = computeAlertsForProperty(within, ASOF);
    const at91Alerts = computeAlertsForProperty(at91, ASOF);

    expect(withinAlerts.some((a) => a.kind === "mortgage_renewal_upcoming")).toBe(true);
    expect(at91Alerts.some((a) => a.kind === "mortgage_renewal_upcoming")).toBe(false);
  });

  it("flags negative projected cash flow, with copy that says 'Projected'", () => {
    const property = makeProperty({
      underwrittenGrossAnnualRent: 12_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 40_000,
    });
    const alerts = computeAlertsForProperty(property, ASOF);
    const alert = alerts.find((a) => a.kind === "negative_cash_flow");
    expect(alert).toBeDefined();
    expect(alert!.message).toMatch(/Projected cash flow/);
  });

  it("does not flag negative cash flow when there's no underwriting data", () => {
    const alerts = computeAlertsForProperty(makeProperty(), ASOF);
    expect(alerts.some((a) => a.kind === "negative_cash_flow")).toBe(false);
  });

  it("flags a red DSCR rating when mortgage + underwriting both exist and coverage is thin", () => {
    const property = makeProperty({
      underwrittenGrossAnnualRent: 20_000,
      underwrittenOtherAnnualIncome: 0,
      underwrittenVacancyRate: 0,
      underwrittenOperatingExpensesTotal: 2_000,
      currentMortgage: makeMortgage({ principal: 500_000, interestRate: 0.06, amortizationMonths: 300 }),
    });
    const alerts = computeAlertsForProperty(property, ASOF);
    expect(alerts.some((a) => a.kind === "dscr_red")).toBe(true);
  });

  it("flags a vacant unit (no active lease)", () => {
    const property = makeProperty({ units: [makeUnit({ activeLease: null })] });
    const alerts = computeAlertsForProperty(property, ASOF);
    expect(alerts).toContainEqual(expect.objectContaining({ kind: "vacant_unit", priority: 6 }));
  });

  it("flags LATE rent above UNPAID rent in priority", () => {
    const lateProperty = makeProperty({ units: [makeUnit({ activeLease: makeLease({ paymentStatus: "LATE" }) })] });
    const unpaidProperty = makeProperty({ units: [makeUnit({ activeLease: makeLease({ paymentStatus: "UNPAID" }) })] });

    const lateAlert = computeAlertsForProperty(lateProperty, ASOF).find((a) => a.kind === "rent_payment_late");
    const unpaidAlert = computeAlertsForProperty(unpaidProperty, ASOF).find((a) => a.kind === "rent_payment_unpaid");

    expect(lateAlert).toBeDefined();
    expect(unpaidAlert).toBeDefined();
    expect(lateAlert!.priority).toBeLessThan(unpaidAlert!.priority);
  });

  it("does not alert on a PAID lease", () => {
    const property = makeProperty({ units: [makeUnit({ activeLease: makeLease({ paymentStatus: "PAID" }) })] });
    const alerts = computeAlertsForProperty(property, ASOF);
    expect(alerts.some((a) => a.kind === "rent_payment_late" || a.kind === "rent_payment_unpaid")).toBe(false);
  });

  it("flags a lease ending within 60 days, but not one ending at 61 days", () => {
    const soon = makeProperty({
      id: "p-soon",
      units: [makeUnit({ activeLease: makeLease({ id: "l-soon", endDate: addDays(ASOF, 60), lastRentIncreaseDate: ASOF }) })],
    });
    const later = makeProperty({
      id: "p-later",
      units: [makeUnit({ activeLease: makeLease({ id: "l-later", endDate: addDays(ASOF, 61), lastRentIncreaseDate: ASOF }) })],
    });

    expect(computeAlertsForProperty(soon, ASOF).some((a) => a.kind === "lease_ending_soon")).toBe(true);
    expect(computeAlertsForProperty(later, ASOF).some((a) => a.kind === "lease_ending_soon")).toBe(false);
  });

  it("does not flag a lease that already ended in the past (not a future 'ending soon')", () => {
    const property = makeProperty({
      units: [makeUnit({ activeLease: makeLease({ endDate: addDays(ASOF, -5), lastRentIncreaseDate: ASOF }) })],
    });
    expect(computeAlertsForProperty(property, ASOF).some((a) => a.kind === "lease_ending_soon")).toBe(false);
  });

  it("flags an info-severity rent-increase-eligible nudge once 12 months have passed since the last increase", () => {
    const property = makeProperty({
      units: [makeUnit({ activeLease: makeLease({ lastRentIncreaseDate: new Date("2024-01-01") }) })],
    });
    const alert = computeAlertsForProperty(property, ASOF).find((a) => a.kind === "rent_increase_eligible");
    expect(alert).toBeDefined();
    expect(alert!.severity).toBe("info");
  });

  it("does not flag rent-increase-eligible before 12 months have passed", () => {
    const property = makeProperty({
      units: [makeUnit({ activeLease: makeLease({ lastRentIncreaseDate: addDays(ASOF, -30) }) })],
    });
    expect(computeAlertsForProperty(property, ASOF).some((a) => a.kind === "rent_increase_eligible")).toBe(false);
  });
});

describe("computeDashboardAlerts", () => {
  it("sorts across properties by priority tier, then urgency, then address", () => {
    const vacant = makeProperty({ id: "p-vacant", address: "Z Vacant St", units: [makeUnit({ activeLease: null })] });
    const pastMaturity = makeProperty({
      id: "p-past",
      address: "A Past St",
      currentMortgage: makeMortgage({ startDate: new Date("2010-01-01"), termMonths: 12, amortizationMonths: 300 }),
    });

    const alerts = computeDashboardAlerts([vacant, pastMaturity], ASOF);

    expect(alerts[0].kind).toBe("mortgage_past_maturity");
    expect(alerts[1].kind).toBe("vacant_unit");
  });
});
