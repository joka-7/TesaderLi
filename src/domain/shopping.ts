/** Shopping lists: grouping, prices and their total. */

import { normalize } from "./deduplicator";
import { DEPARTMENTS, type Department, type KnownPrice, type ShoppingItem } from "./models";

export const DEPARTMENT_NAMES: Readonly<Record<Department, string>> = {
  produce: "פירות וירקות",
  bakery: "לחם ומאפים",
  dairy: "חלב וביצים",
  meat: "בשר ודגים",
  pantry: "מזווה",
  frozen: "קפואים",
  drinks: "שתייה",
  cleaning: "ניקיון ובית",
  pharmacy: "היגיינה ופארם",
  other: "שונות",
};

export interface DepartmentGroup {
  readonly department: Department;
  readonly items: readonly ShoppingItem[];
}

export function byDepartment(items: readonly ShoppingItem[]): readonly DepartmentGroup[] {
  return DEPARTMENTS.map((department) => ({
    department,
    items: items.filter((item) => item.department === department),
  })).filter((group) => group.items.length > 0);
}

/** "2 ק\"ג"; empty for one of something. */
export function amountLabel({ amount, unit }: ShoppingItem): string {
  if (unit) return `${amount} ${unit}`;
  return amount === 1 ? "" : `${amount}`;
}

/** What a line costs: the price of one, times how many. */
export function lineCost({ price, amount }: ShoppingItem): number | undefined {
  return price === undefined ? undefined : price * amount;
}

export interface ShoppingTotal {
  readonly cost: number;
  /** At least one price in it is the AI's guess. */
  readonly isEstimate: boolean;
  /** Items nobody gave a price for, so they are not in it. */
  readonly unpriced: number;
}

export function totalOf(items: readonly ShoppingItem[]): ShoppingTotal {
  const priced = items.filter((item) => item.price !== undefined);
  return {
    cost: priced.reduce((sum, item) => sum + (lineCost(item) ?? 0), 0),
    isEstimate: priced.some((item) => !item.isOwnPrice),
    unpriced: items.length - priced.length,
  };
}

/** "12.90 ₪", "85 ₪" */
export function shekels(cost: number): string {
  const rounded = Math.round(cost * 100) / 100;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(2)} ₪`;
}

/** Same thing, same unit: a kilo of tomatoes and one tomato have two prices. */
export function priceKey({ name, unit = "" }: Pick<ShoppingItem, "name" | "unit">): string {
  return `${normalize(name)}|${normalize(unit)}`;
}

/** Put the user's own prices in place of the estimates. */
export function withKnownPrices(items: readonly ShoppingItem[], known: readonly KnownPrice[]): readonly ShoppingItem[] {
  return items.map((item) => {
    const own = known.find(({ id }) => id === priceKey(item));
    return own ? { ...item, price: own.price, isOwnPrice: true } : item;
  });
}

export function rememberPrice(known: readonly KnownPrice[], item: ShoppingItem): readonly KnownPrice[] {
  if (item.price === undefined || !item.isOwnPrice) return known;
  const id = priceKey(item);
  return [...known.filter((price) => price.id !== id), { id, price: item.price }];
}
