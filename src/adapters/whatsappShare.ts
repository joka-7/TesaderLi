import { groupTasks, taskDetail } from "../domain/checklist";
import type { ExtractedBundle } from "../domain/models";

/** The unticked tasks as a WhatsApp message; empty when everything is done. */
export function checklistMessage(bundle: ExtractedBundle): string {
  const sections = groupTasks({ ...bundle, tasks: bundle.tasks.filter((task) => !task.completed) }).map(
    ({ heading, tasks }) =>
      [
        `*${heading}*`,
        ...tasks.map((task) => {
          const detail = taskDetail(bundle, task);
          return `☐ ${task.title}${detail ? ` (${detail})` : ""}`;
        }),
      ].join("\n"),
  );
  return sections.join("\n\n");
}

export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

/** The two browser features sharing needs; injectable for tests. */
export type ShareTarget = Partial<Pick<Navigator, "share" | "clipboard">>;

/** Open the phone's share sheet, or copy the text where there is none. */
export async function shareText(text: string, target: ShareTarget = navigator): Promise<ShareOutcome> {
  if (target.share) {
    try {
      await target.share({ text });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    }
  }
  try {
    await target.clipboard?.writeText(text);
    return target.clipboard ? "copied" : "failed";
  } catch {
    return "failed";
  }
}
