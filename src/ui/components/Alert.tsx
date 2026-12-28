import type { ReactNode } from "react";

export interface AlertProps {
  readonly text: string;
  /** A provider's own words, usually in English. */
  readonly detail?: string;
  readonly children?: ReactNode;
}

export function Alert({ text, detail, children }: AlertProps) {
  return (
    <div role="alert" className="my-3 rounded-[14px] bg-alert px-3.5 py-3 text-alert-ink">
      <p className="font-medium">{text}</p>
      {detail && (
        <p dir="ltr" className="mt-1.5 text-left text-[13px] break-words whitespace-pre-line">
          {detail}
        </p>
      )}
      {children}
    </div>
  );
}
