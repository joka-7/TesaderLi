import { describe, expect, it } from "vitest";
import { shoppingMessage } from "../../src/adapters/shoppingMessage";
import type { ShoppingItem } from "../../src/domain/models";
import { amountLabel, byDepartment, rememberPrice, shekels, totalOf, withKnownPrices } from "../../src/domain/shopping";

const item = (overrides: Partial<ShoppingItem> = {}): ShoppingItem => ({
  id: "s1",
  name: "חלב",
  amount: 1,
  department: "dairy",
  bought: false,
  ...overrides,
});
const LIST = [
  item({ amount: 2, price: 7.1 }),
  item({ id: "s2", name: "עגבניות", department: "produce", unit: 'ק"ג', amount: 1.5, price: 8 }),
  item({ id: "s3", name: "גבינה" }),
];

describe("a shopping list", () => {
  it("is grouped in the order of the shop", () => {
    expect(byDepartment(LIST).map(({ department, items }) => [department, items.length])).toEqual([["produce", 1], ["dairy", 2]]);
  });

  it("adds up what has a price, and says when that is an estimate", () => {
    const { cost, isEstimate, unpriced } = totalOf(LIST);
    expect([shekels(cost), isEstimate, unpriced]).toEqual(["26.20 ₪", true, 1]);
    expect(totalOf([item({ price: 5, isOwnPrice: true })]).isEstimate).toBe(false);
  });

  it("names amounts", () => {
    expect(LIST.map(amountLabel)).toEqual(["2", '1.5 ק"ג', ""]);
  });

  it("uses the person's own price next time, for the same unit", () => {
    const own = rememberPrice([], item({ name: "חלב!", price: 6.5, isOwnPrice: true }));
    expect(withKnownPrices(LIST, own)[0]).toMatchObject({ price: 6.5, isOwnPrice: true });
    expect(withKnownPrices([item({ unit: "ארגז", price: 70 })], own)[0]?.price).toBe(70);
    expect(rememberPrice(own, item({ price: 9 }))).toBe(own);
    expect(rememberPrice(own, item({ price: 7, isOwnPrice: true }))).toEqual([{ id: "חלב|", price: 7 }]);
  });

  it("is sent without what was bought", () => {
    expect(shoppingMessage([...LIST.slice(0, 2), item({ id: "s4", name: "גבינה", bought: true })])).toBe(
      '*פירות וירקות*\n☐ עגבניות 1.5 ק"ג\n\n*חלב וביצים*\n☐ חלב 2',
    );
    expect(shoppingMessage([item({ bought: true })])).toBe("");
  });
});
