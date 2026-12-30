import type { Child } from "../../domain/models";

const COLORS = 5;

/** A child's colour, with the name for screen readers. Where there is room, use {@link ChildTag}. */
export function ChildDot({ childId, family }: { readonly childId: string | undefined; readonly family: readonly Child[] }) {
  const index = family.findIndex(({ id }) => id === childId);
  const child = family[index];
  if (!child) return null;
  return (
    <span className={`tag-${index % COLORS} shrink-0 rounded-full`}>
      <span aria-hidden="true" className="block size-2.5 rounded-full bg-current" />
      <span className="sr-only">{child.name}</span>
    </span>
  );
}
