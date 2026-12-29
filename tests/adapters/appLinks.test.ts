import { describe, expect, it } from "vitest";
import { appMyTripLink, azKavanuLink, kandoneLink, stepByLearnLink } from "../../src/adapters/appLinks";
import { bundle, event, task, timed } from "../fixtures";

function read(link: string | undefined) {
  const url = new URL(link ?? "");
  expect(url.search).toBe(""); // a query would reach the site's server
  return { site: url.origin, fields: Object.fromEntries(new URLSearchParams(url.hash.slice(1))) };
}

describe("kandoneLink", () => {
  it("sends tasks with when they are due and what they are for", () => {
    const items = bundle({ events: [event()] });
    const { site, fields } = read(
      kandoneLink(items, [
        task({ eventId: "e1" }),
        task({ title: "לשלם & לחתום", category: "payment", dueDate: "2027-01-03", dueTime: "09:00" }),
        task({ title: "להתקשר", category: "action", eventId: "e1" }),
      ]),
    );
    expect([site, fields["tasks"]]).toEqual(["https://kan-done.vercel.app", "1"]);
    expect(JSON.parse(fields["items"] ?? "")).toEqual([
      { name: "מים", due: "2027-01-07", notes: "טיול שנתי" },
      { name: "לשלם & לחתום", due: "2027-01-03", time: "09:00" },
      { name: "להתקשר", notes: "טיול שנתי" },
    ]);
  });

  it("stops at what the other app takes", () => {
    const { fields } = read(kandoneLink(bundle(), Array.from({ length: 60 }, () => task())));
    expect(JSON.parse(fields["items"] ?? "")).toHaveLength(50);
  });
});

describe("azKavanuLink", () => {
  it("sends a meeting with its length", () => {
    expect(read(azKavanuLink(timed({ title: "שיעור\nדף יומי", endTime: "19:15" })))).toEqual({
      site: "https://kavanu-yahad.vercel.app",
      fields: { meeting: "1", name: "שיעור דף יומי", start: "2026-12-30T17:30", tz: "Asia/Jerusalem", dur: "105" },
    });
  });

  it("takes an hour when no end is given, passes midnight, and stays within a day", () => {
    const length = (change: Parameters<typeof timed>[0]) => read(azKavanuLink(timed(change))).fields["dur"];
    expect(length({})).toBe("60");
    expect(length({ startTime: "23:30", endTime: "00:30" })).toBe("60");
    expect(length({ endDate: "2027-01-02", endTime: "18:00" })).toBe("1440");
  });

  it("needs an hour", () => {
    expect(azKavanuLink(event())).toBeUndefined();
  });
});

describe("stepByLearnLink", () => {
  const exam = event({ category: "exam", title: "📝 מבחן בחשבון", startDate: "2027-01-03" });

  it("sends the material as the topic, and the date with the background", () => {
    expect(read(stepByLearnLink({ ...exam, notes: "שברים\nואחוזים" }))).toEqual({
      site: "https://step-by-learn.vercel.app",
      fields: { course: "1", topic: "שברים ואחוזים (מבחן בחשבון)", background: "לקראת מבחן ביום ראשון 3.1.2027." },
    });
    expect(read(stepByLearnLink(exam)).fields["topic"]).toBe("מבחן בחשבון");
  });

  it("moves long material to the background", () => {
    const { fields } = read(stepByLearnLink({ ...exam, notes: "פרק ".repeat(400) }));
    expect(fields["topic"]).toBe("מבחן בחשבון");
    expect(fields["background"]).toContain("החומר: פרק פרק");
    expect(fields["background"]).toHaveLength(1000);
  });
});

describe("appMyTripLink", () => {
  const trip = bundle({ title: "צפון", events: [event({ title: "צימר", location: "ראש פינה" })], tasks: [task()] });

  it("sends the message itself, cut to what the other app takes", () => {
    expect(read(appMyTripLink(trip, "נוסעים לצפון")).fields).toEqual({ trip: "1", text: "נוסעים לצפון" });
    expect(read(appMyTripLink(trip, "א".repeat(9000))).fields["text"]).toHaveLength(8000);
  });

  it("writes what was found when the message is gone", () => {
    expect(read(appMyTripLink(trip, "")).fields["text"]).toBe("צפון\nצימר: יום חמישי 7.1, כל היום, ראש פינה\nמים");
  });
});
