import { useState } from "react";
import { shoppingMessage } from "../../adapters/shoppingMessage";
import { shareText, type ShareOutcome } from "../../adapters/whatsappShare";
import type { SavedBundle, ShoppingItem } from "../../domain/models";
import { t } from "../../i18n";
import { Icon } from "./Icon";
import { Page } from "./Page";
import { ShoppingList } from "./ShoppingList";

export interface ShoppingScreenProps {
  readonly bundles: readonly SavedBundle[];
  readonly onChange: (bundleId: string, item: ShoppingItem) => void;
  readonly onRemove: (bundleId: string, itemId: string) => void;
  readonly onBack: () => void;
  readonly onAdd: () => void;
}

/** The lists of every message that still has something to buy, as one. */
export function ShoppingScreen({ bundles, onChange, onRemove, onBack, onAdd }: ShoppingScreenProps) {
  const [outcome, setOutcome] = useState<ShareOutcome>("shared");
  const isOpenList = (bundle: SavedBundle): boolean => bundle.shopping.some((item) => !item.bought);
  // Fixed on opening, so ticking the last thing of a message doesn't take it off the screen.
  const [openedWith] = useState(() => new Set(bundles.filter(isOpenList).map(({ id }) => id)));
  const lists = bundles.filter((bundle) => openedWith.has(bundle.id) || isOpenList(bundle));
  // Ids repeat from one message to the next, so each is shown under its place here.
  const shown = lists.flatMap((bundle) => bundle.shopping.map((item) => ({ bundleId: bundle.id, item, key: `${bundle.id}/${item.id}` })));
  const items = shown.map(({ item, key }) => ({ ...item, id: key }));
  const toBuy = shoppingMessage(items);
  const sourceOf = (key: string) => shown.find((entry) => entry.key === key);

  return (
    <Page
      title={t.byHand.shoppingTitle}
      onBack={onBack}
      action={
        <button type="button" onClick={onAdd} aria-label={t.byHand.addItem} className="icon-btn -me-2">
          <Icon name="plus" />
        </button>
      }
      footer={
        <button type="button" className="btn" disabled={!toBuy} onClick={() => void shareText(toBuy).then(setOutcome)}>
          {toBuy && <Icon name="share" size={20} />}
          {!toBuy ? t.result.allBought : outcome === "copied" ? t.result.listCopied : t.result.share}
        </button>
      }
    >
      <div className="px-4 py-3">
        <ShoppingList
          items={items}
          onChange={(next) => {
            const source = sourceOf(next.id);
            if (source) onChange(source.bundleId, { ...next, id: source.item.id });
          }}
          onRemove={(key) => {
            const source = sourceOf(key);
            if (source) onRemove(source.bundleId, source.item.id);
          }}
        />
      </div>
    </Page>
  );
}
