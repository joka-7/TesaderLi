import { useState, type FormEvent } from "react";
import type { ShoppingItem } from "../../domain/models";
import { amountLabel, byDepartment, DEPARTMENT_NAMES, lineCost, shekels, totalOf } from "../../domain/shopping";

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
        <span className="text-sm text-muted">מוצר</span>
        <input className="field" required value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-sm text-muted">כמות{item.unit && ` (${item.unit})`}</span>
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
          <span className="text-sm text-muted">מחיר ל{item.unit ? `-${item.unit} אחד` : "יחידה"}, ₪</span>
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
      <p className="text-sm text-muted">מחיר שתיקנת יישמר גם לרשימות הבאות.</p>
      <button type="submit" className="btn">
        שמירה
      </button>
      <div className="flex justify-between">
        <button type="button" className="py-2 font-medium text-accent" onClick={onCancel}>
          ביטול
        </button>
        <button type="button" className="py-2 font-medium text-alert-ink" onClick={onRemove}>
          מחיקת המוצר
        </button>
      </div>
    </form>
  );
}

function costText(item: ShoppingItem): string {
  const cost = lineCost(item);
  if (cost === undefined) return "הוספת מחיר";
  return item.isOwnPrice ? shekels(cost) : `בערך ${shekels(cost)}`;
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
        <section key={department}>
          <h2 className="mt-4 mb-1.5 font-bold first:mt-0">{DEPARTMENT_NAMES[department]}</h2>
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
                    onRemove={() => onRemove(item.id)}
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
                      <span className="font-medium">{item.name}</span>{" "}
                      <span className="text-sm text-muted">{amountLabel(item)}</span>
                    </span>
                  </label>
                  <button
                    type="button"
                    aria-label={`${item.name}: ${costText(item)}, שינוי`}
                    onClick={() => setEditedId(item.id)}
                    className="shrink-0 py-2.5 text-sm text-accent"
                  >
                    {costText(item)}
                  </button>
                </li>
              ),
            )}
          </ul>
        </section>
      ))}
      <section className="card mt-4 bg-note" aria-label="סך הכול">
        <p className="flex justify-between text-base font-bold">
          <span>סך הכול</span>
          <span>
            {isEstimate && "בערך "}
            {shekels(cost)}
          </span>
        </p>
        <p className="mt-0.5 text-sm">
          {isEstimate && 'מחירים עם "בערך" הם הערכה של ה-AI, ולא מחירים של חנות. '}
          {unpriced > 0 && (unpriced === 1 ? "למוצר אחד אין מחיר." : `ל-${unpriced} מוצרים אין מחיר.`)}
        </p>
      </section>
    </div>
  );
}
