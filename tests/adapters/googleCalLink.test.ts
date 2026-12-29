import { describe, expect, it } from "vitest";
import { googleCalLink } from "../../src/adapters/googleCalLink";
import { event, timed } from "../fixtures";

const paramsOf = (e: ReturnType<typeof event>) => new URL(googleCalLink.linkFor(e)).searchParams;

describe("googleCalLink", () => {
  it("opens Google Calendar's template page in Israel time", () => {
    const url = new URL(googleCalLink.linkFor(event()));
    expect(url.origin + url.pathname).toBe("https://calendar.google.com/calendar/render");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("ctz")).toBe("Asia/Jerusalem");
  });

  it.each([
    ["one whole day", event(), "20270107/20270108"],
    ["several days, across a month", event({ startDate: "2027-01-30", endDate: "2027-01-31" }), "20270130/20270201"],
    ["an hour by default", timed(), "20261230T173000/20261230T183000"],
    ["a stated end", timed({ endTime: "19:15" }), "20261230T173000/20261230T191500"],
    ["past midnight", timed({ startTime: "23:30" }), "20261230T233000/20261231T003000"],
  ])("dates: %s", (_, e, dates) => expect(paramsOf(e).get("dates")).toBe(dates));

  it("encodes Hebrew and characters a URL gives meaning to", () => {
    const e = event({ title: "טיול & פיקניק #2", location: "גן סאקר", notes: "מים + כובע\nחולצה=לבנה" });
    const link = googleCalLink.linkFor(e);
    expect(link).toContain("text=%D7%98%D7%99%D7%95%D7%9C");
    expect(paramsOf(e).get("text")).toBe("טיול & פיקניק #2");
    expect(paramsOf(e).get("location")).toBe("גן סאקר");
    expect(paramsOf(e).get("details")).toBe("מים + כובע\nחולצה=לבנה");
  });

  it("leaves out what isn't known", () => {
    expect(paramsOf(event()).has("location")).toBe(false);
    expect(paramsOf(event()).has("details")).toBe(false);
  });
});
