import { useState, type FormEvent } from "react";
import type { ShoppingItem } from "../../domain/models";
import { amountLabel, byDepartment, lineCost, shekels, totalOf } from "../../domain/shopping";
import { t } from "../../i18n";

interface ItemFormProps {
  readonly item: ShoppingItem;
  readonly onSave: (item: ShoppingItem) => void;
  readonly onCancel: () => void;
  readonly onRemove: () => void;
}

function ItemForm({ item, onSave, onCancel, onRemove }: ItemFormProps) {
  const [name, setName] = useState(item.name);
  const [amount, setAmount] = useState(`${item.amount}`);
  const [price, setPrice] = useState(item.price === undefined ? "" : `${item.price}`);

  function submit(submitted: FormEvent): void {
    submitted.preventDefault();
    const { price: _, isOwnPrice, ...rest } = item;
    const isPriceKept = price !== "" && Number(price) === item.price;
    onSave({
      ...rest,
      name: name.trim() || item.name,
      amount: Number(amount) || 1,
      ...(price === "" ? {} : { price: Number(price) }),
      // Only a price the person wrote is theirs; saving an estimate as it is leaves it an estimate.
      ...(price !== "" && (!isPriceKept || isOwnPrice) ? { isOwnPrice: true } : {}),
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3 py-3">
      <label className="block">
        <span className="text-sm text-muted">{t.shopping.product}</span>
        <input className="field" required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-sm text-muted">{t.shopping.amount(item.unit)}</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            className="field"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </label>
        <label className="block">
          <span className="text-sm text-muted">{t.shopping.priceOf(item.unit)}</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            className="field"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
          />
        </label>
      </div>
      <p className="text-sm text-muted">{t.shopping.priceKept}</p>
      <button type="submit" className="btn">
        {t.save}
      </button>
      <div className="flex justify-between">
        <button type="button" className="py-2 font-medium text-accent" onClick={onCancel}>
          {t.cancel}
        </button>
        <button type="button" className="py-2 font-medium text-alert-ink" onClick={onRemove}>
          {t.shopping.remove}
        </button>
      </div>
    </form>
  );
}

function costText(item: ShoppingItem): string {
  const cost = lineCost(item);
  if (cost === undefined) return t.shopping.addPrice;
  return item.isOwnPrice ? shekels(cost) : t.shopping.about(shekels(cost));
}

export interface ShoppingListProps {
  readonly items: readonly ShoppingItem[];
  readonly onChange: (item: ShoppingItem) => void;
  readonly onRemove: (itemId: string) => void;
}

export function ShoppingList({ items, onChange, onRemove }: ShoppingListProps) {
  const [editedId, setEditedId] = useState<string | null>(null);
  const { cost, isEstimate, unpriced } = totalOf(items);
  return (
    <div data-guide="shopping">
      {byDepartment(items).map(({ department, items: group }) => (
        <section key={department} className="mt-4 first:mt-0">
          <h2 className="mb-1.5 font-bold">{t.shopping.departments[department]}</h2>
          <ul className="card divide-y divide-line py-0">
            {group.map((item) =>
              item.id === editedId ? (
                <li key={item.id}>
                  <ItemForm
                    item={item}
                    onSave={(next) => {
                      onChange(next);
                      setEditedId(null);
                    }}
                    onCancel={() => setEditedId(null)}
                    onRemove={() => {
                      setEditedId(null);
                      onRemove(item.id);
                    }}
                  />
                </li>
              ) : (
                <li key={item.id} className="flex items-center gap-2">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5">
                    <input
                      type="checkbox"
                      className="check"
                      checked={item.bought}
                      onChange={() => onChange({ ...item, bought: !item.bought })}
                    />
                    <span className={`min-w-0 ${item.bought ? "text-muted line-through" : ""}`}>
                      <bdi className="font-medium">{item.name}</bdi>{" "}
                      <bdi className="text-sm text-muted">{amountLabel(item)}</bdi>
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={t.shopping.editItem(item.name, costText(item))}
                    onClick={() => setEditedId(item.id)}
                    className="flex min-h-11 shrink-0 items-center text-sm text-accent"
                  >
                    <span className={lineCost(item) !== undefined && !item.isOwnPrice ? "rounded-full bg-note px-2.5 py-1 text-ink" : ""}>
                      {costText(item)}
                    </span>
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
      <section className="card mt-4 bg-note" aria-label={t.shopping.total}>
        <p className="flex justify-between text-base font-bold">
          <span>{t.shopping.total}</span>
          <span>{isEstimate ? t.shopping.about(shekels(cost)) : shekels(cost)}</span>
        </p>
        <p className="mt-0.5 text-sm">
          {isEstimate && `${t.shopping.estimates} `}
          {unpriced > 0 && t.shopping.unpriced(unpriced)}
        </p>
      </section>
    </div>
  );
}
