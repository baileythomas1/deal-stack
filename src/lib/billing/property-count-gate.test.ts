import { describe, expect, it } from "vitest";
import { evaluatePropertyCountGate } from "./property-count-gate";

describe("evaluatePropertyCountGate", () => {
  it("allows a FREE user with 0 properties", () => {
    expect(evaluatePropertyCountGate(0, "FREE")).toEqual({ allowed: true, currentCount: 0, cap: 1 });
  });

  it("blocks a FREE user who already has 1 property (at the cap)", () => {
    expect(evaluatePropertyCountGate(1, "FREE")).toEqual({ allowed: false, currentCount: 1, cap: 1 });
  });

  it("blocks a FREE user with more than 1 property", () => {
    expect(evaluatePropertyCountGate(5, "FREE").allowed).toBe(false);
  });

  it("is uncapped for PRO regardless of count", () => {
    expect(evaluatePropertyCountGate(5, "PRO")).toEqual({ allowed: true, currentCount: 5, cap: null });
  });

  it("is uncapped for PREMIUM and ENTERPRISE (forward-compatible, even though unsellable today)", () => {
    expect(evaluatePropertyCountGate(5, "PREMIUM").allowed).toBe(true);
    expect(evaluatePropertyCountGate(5, "ENTERPRISE").allowed).toBe(true);
  });
});
