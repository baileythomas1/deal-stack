import { describe, expect, it } from "vitest";
import { computeActivityFeed } from "./activity";
import { makeLease, makeMortgage, makeProperty, makeUnit } from "./test-fixtures";

describe("computeActivityFeed", () => {
  it("produces all 6 event kinds from one fixture", () => {
    const property = makeProperty({
      id: "p1",
      address: "1 Main St",
      createdAt: new Date("2024-01-01"),
      currentMortgage: makeMortgage({ id: "m1", lender: "Bank A", createdAt: new Date("2024-01-02") }),
      units: [
        makeUnit({
          id: "u1",
          label: "Unit A",
          createdAt: new Date("2024-01-03"),
          leases: [
            makeLease({
              id: "l1",
              tenantName: "Alice",
              createdAt: new Date("2024-01-04"),
              status: "ENDED",
              updatedAt: new Date("2024-06-01"),
              lastRentIncreaseDate: new Date("2024-05-01"),
            }),
          ],
        }),
      ],
    });

    const items = computeActivityFeed([property]);
    const kinds = items.map((i) => i.kind).sort();

    expect(kinds).toEqual(["lease_created", "lease_ended", "mortgage_created", "property_created", "rent_increase", "unit_created"].sort());
  });

  it("sorts items descending by timestamp, most recent first", () => {
    const property = makeProperty({
      id: "p1",
      createdAt: new Date("2020-01-01"),
      units: [
        makeUnit({
          id: "u1",
          createdAt: new Date("2021-01-01"),
          leases: [makeLease({ id: "l1", createdAt: new Date("2023-01-01") })],
        }),
      ],
    });

    const items = computeActivityFeed([property]);
    const timestamps = items.map((i) => i.timestamp.getTime());
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
  });

  it("caps the feed at 15 items even when more events exist", () => {
    const units = Array.from({ length: 20 }, (_, i) =>
      makeUnit({ id: `u${i}`, createdAt: new Date(2020, 0, i + 1) })
    );
    const property = makeProperty({ id: "p1", units });

    const items = computeActivityFeed([property]);
    expect(items.length).toBe(15);
  });

  it("produces stable, unique ids across items", () => {
    const property = makeProperty({
      id: "p1",
      units: [
        makeUnit({
          id: "u1",
          leases: [makeLease({ id: "l1", status: "ENDED", lastRentIncreaseDate: new Date("2024-01-01") })],
        }),
      ],
    });

    const items = computeActivityFeed([property]);
    const ids = items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("omits mortgage_created when there's no mortgage, and lease_ended/rent_increase when not applicable", () => {
    const property = makeProperty({
      id: "p1",
      currentMortgage: null,
      units: [makeUnit({ id: "u1", leases: [makeLease({ id: "l1", status: "ACTIVE", lastRentIncreaseDate: null })] })],
    });

    const kinds = computeActivityFeed([property]).map((i) => i.kind);
    expect(kinds).not.toContain("mortgage_created");
    expect(kinds).not.toContain("lease_ended");
    expect(kinds).not.toContain("rent_increase");
  });
});
