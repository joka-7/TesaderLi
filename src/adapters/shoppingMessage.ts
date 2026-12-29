import type { ShoppingItem } from "../domain/models";
import { amountLabel, byDepartment } from "../domain/shopping";
import { t } from "../i18n";

/** What is still to be bought, by department; empty when everything was. */
export function shoppingMessage(items: readonly ShoppingItem[]): string {
  return byDepartment(items.filter((item) => !item.bought))
    .map(({ department, items: group }) =>
      [`*${t.shopping.departments[department]}*`, ...group.map((item) => ["☐", item.name, amountLabel(item)].join(" ").trim())].join("\n"),
    )
    .join("\n\n");
}
