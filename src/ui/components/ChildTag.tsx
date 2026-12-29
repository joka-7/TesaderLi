import type { Child } from "../../domain/models";

const COLORS = 5;

/** A child's name in a colour of its own. */
export function ChildTag({ childId, family }: { readonly childId: string | undefined; readonly family: readonly Child[] }) {
  const index = family.findIndex(({ id }) => id === childId);
  const child = family[index];
  if (!child) return null;
  return <span className={`tag tag-${index % COLORS}`}>{child.name}</span>;
}
