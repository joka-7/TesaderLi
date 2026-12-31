import { describe, expect, it } from "vitest";
import { withChildName } from "../../src/domain/childName";
import type { CalendarEventItem } from "../../src/domain/models";

const event: CalendarEventItem = {
  id: "e1",
  title: "אימון כדורסל",
  category: "training",
  startDate: "2027-01-03",
  endDate: "2027-01-03",
  isAllDay: true,
  reminders: [],
  childId: "c1",
};
const family = [{ id: "c1", name: "נועה" }];

describe("withChildName", () => {
  it("says which child the calendar entry is for", () => {
    expect(withChildName(event, family).title).toBe("אימון כדורסל (נועה)");
  });
  it("leaves a title that says so already, and an event of no child", () => {
    expect(withChildName({ ...event, title: "אימון של נועה" }, family).title).toBe("אימון של נועה");
    expect(withChildName(event, []).title).toBe("אימון כדורסל");
  });
});
