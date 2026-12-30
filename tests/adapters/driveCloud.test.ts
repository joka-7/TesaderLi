import { describe, expect, it, vi } from "vitest";
import { driveCloud, type DriveCloudOptions } from "../../src/adapters/driveCloud";
import { FakeDrive } from "../fakeDrive";
import { memoryStorage } from "../memoryStorage";

function device(google: FakeDrive, storage = memoryStorage()) {
  const options: DriveCloudOptions = {
    clientId: "test",
    storage,
    fetchImpl: google.fetch,
    loadGis: google.loadGis as unknown as NonNullable<DriveCloudOptions["loadGis"]>,
    flushDelayMs: 0,
    persistDeviceId: true,
    sleep: async () => {},
  };
  return { storage, cloud: driveCloud(options) };
}

const record = (id: string, value = 1) => ({ id, kind: "child", value });

describe("driveCloud", () => {
  it("brings one device's records to another", async () => {
    const google = new FakeDrive();
    const [phone, laptop] = [device(google), device(google)];
    expect(phone.cloud.wasConnected()).toBe(false);
    await phone.cloud.connect();
    await phone.cloud.push([record("a"), record("b")]);
    await laptop.cloud.connect();
    await laptop.cloud.pull(); // as the app does: a write is then stamped after what it has read
    await laptop.cloud.push([record("b", 2)]);
    expect(await phone.cloud.pull()).toEqual(expect.arrayContaining([record("a"), record("b", 2)]));
    expect([...google.files.values()].map(({ name }) => name.startsWith("tesaderli-"))).toEqual([true, true]);
    expect(phone.cloud.wasConnected()).toBe(true);
  });

  it("reports the account, and that signing in is needed on the next visit after the hour", async () => {
    const google = new FakeDrive();
    const { cloud, storage } = device(google);
    const seen = vi.fn();
    cloud.watch(seen);
    await cloud.connect();
    expect(seen.mock.calls).toEqual([[null], ["me@example.com"]]);
    storage.setItem("tesaderli.drive.session", JSON.stringify({ accessToken: "old", expiresAt: 0, user: { uid: "u1" } }));
    const later = device(google, storage).cloud;
    later.watch(seen);
    expect(seen).toHaveBeenLastCalledWith(null);
    expect(later.wasConnected()).toBe(true);
    await expect(later.pull()).rejects.toMatchObject({ code: "expired" });
  });

  it("does not mix two people's data", async () => {
    const google = new FakeDrive();
    const { cloud } = device(google);
    await cloud.connect();
    await cloud.disconnect();
    google.account = { sub: "u2", email: "other@example.com", name: "Other" };
    await expect(cloud.connect()).rejects.toMatchObject({ code: "other-account" });
    expect(cloud.wasConnected()).toBe(false);
    await expect(cloud.pull()).rejects.toMatchObject({ code: "expired" });
  });

  it("disconnecting leaves the files, erasing removes them", async () => {
    const google = new FakeDrive();
    const { cloud } = device(google);
    await cloud.connect();
    await cloud.push([record("a")]);
    cloud.noteSynced("x");
    await cloud.disconnect();
    expect([google.files.size, cloud.wasConnected(), cloud.syncedThrough()]).toEqual([1, false, null]);
    await cloud.connect();
    await cloud.erase();
    expect([google.files.size, cloud.wasConnected()]).toEqual([0, false]);
  });

  it.each([
    ["popup_failed_to_open", "popup-blocked"],
    ["popup_closed", "not-completed"],
  ])("explains %s", async (type, code) => {
    const google = new FakeDrive();
    google.signInError = type;
    await expect(device(google).cloud.connect()).rejects.toMatchObject({ code });
  });

  it.each([
    [401, "expired"],
    [403, "refused"],
  ])("explains an answer of %i", async (status, code) => {
    const google = new FakeDrive();
    const { cloud } = device(google);
    await cloud.connect();
    google.status = status;
    await expect(cloud.pull()).rejects.toMatchObject({ code });
  });
});
