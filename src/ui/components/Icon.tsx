const PATHS = {
  image: "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM21 16l-5-5-9 9M8.5 8a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  pdf: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6",
  settings: "M4 7h9.4M18.6 7H20M4 17h1.4M10.6 17H20M16 4.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2zM8 14.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2z",
  edit: "M4 20l1-4L16 5l3 3L8 19z",
  back: "M9 5l7 7-7 7",
  key: "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM11 12l8-8M16 7l3 3",
  chat: "M4 5h16v11H10l-5 4v-4H4z",
  close: "M6 6l12 12M18 6L6 18",
  plus: "M12 5v14M5 12h14",
  share: "M12 15V4M8 8l4-4 4 4M5 13v7h14v-7",
  help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.2a2.6 2.6 0 1 1 3.6 2.6c-.8.4-1.1.9-1.1 1.8M12 16.8v.1",
  lines: "M5 6h14M5 11h14M5 16h9",
  install: "M12 4v11M8 11l4 4 4-4M5 19h14",
  forward: "M15 5l-7 7 7 7",
} as const;

export interface IconProps {
  readonly name: keyof typeof PATHS;
  readonly size?: number;
}

/** Decorative: whatever holds it carries the name. */
export function Icon({ name, size = 22 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={name === "back" || name === "forward" ? "ltr:-scale-x-100" : undefined}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
