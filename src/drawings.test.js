import { beforeEach, expect, test, vi } from "vitest";
import { fakeDeviceStorage } from "./fakeDeviceStorage.js";

const KEY = "a1/scene/moon-landing";
const barrel = { id: "b", type: "artifact", artifact: "barrel", color: "#A8713F", x: 50, y: 60, size: 100 };
let device;
let drawings;

// Loads the saving code fresh, as if the app had just been opened on the same device.
const reopenApp = async () => {
  vi.resetModules();
  drawings = await import("./drawings.js");
};
const moon = (layers, more) => ({
  ...drawings.newDrawing({ profileId: "a1", sceneId: "moon-landing", width: 700, height: 450 }), layers, ...more,
});

beforeEach(async () => {
  device = fakeDeviceStorage();
  vi.stubGlobal("indexedDB", device.indexedDB);
  await reopenApp();
});

test("a drawing comes back whole after the app is closed, with its size, ID and version", async () => {
  const drawing = moon([barrel]);
  await drawings.saveDrawing(KEY, drawing);
  await reopenApp();
  expect(await drawings.loadDrawing(KEY)).toEqual(drawing);
  expect(drawing).toMatchObject({ version: 1, profileId: "a1", sceneId: "moon-landing", level: null, width: 700, height: 450 });
  expect(drawing.id).toBeTruthy();
  expect(await drawings.loadDrawing("b2/scene/moon-landing")).toBeUndefined();
});

test("quick changes are saved in order, and the newest one wins", async () => {
  const first = moon([]);
  const saves = [1, 2, 3, 4, 5].map(x => drawings.saveDrawing(KEY, { ...first, layers: [{ ...barrel, x }] }));
  expect((await drawings.loadDrawing(KEY)).layers[0].x).toBe(5); // even before the device has finished
  await Promise.all(saves);
  expect(device.saved.get(KEY).layers[0].x).toBe(5);
  expect(device.writes).toBeLessThan(5);
});

test("when the device is full, the last saved drawing is safe and the new one is kept until it fits", async () => {
  const drawing = moon([barrel]);
  await drawings.saveDrawing(KEY, drawing);
  device.full = true;
  const bigger = { ...drawing, layers: [barrel, { ...barrel, id: "c" }] };
  await expect(drawings.saveDrawing(KEY, bigger)).rejects.toThrow(/full/);
  expect(device.saved.get(KEY).layers).toHaveLength(1);
  expect((await drawings.loadDrawing(KEY)).layers).toHaveLength(2);
  expect(drawings.isUnsaved(KEY)).toBe(true);

  device.full = false;
  await drawings.saveDrawing(KEY, bigger);
  expect(device.saved.get(KEY).layers).toHaveLength(2);
  expect(drawings.isUnsaved(KEY)).toBe(false);
});

test("a drawing can be removed, even while it is still being saved", async () => {
  drawings.saveDrawing(KEY, moon([barrel]));
  await drawings.saveDrawing(KEY, null);
  expect(device.saved.has(KEY)).toBe(false);
  expect(await drawings.loadDrawing(KEY)).toBeUndefined();
});

test("storage that fails to open is tried again next time", async () => {
  device.saved.set(KEY, moon([barrel]));
  device.broken = true;
  await expect(drawings.loadDrawing(KEY)).rejects.toThrow();
  device.broken = false;
  expect((await drawings.loadDrawing(KEY)).layers).toHaveLength(1);
});

test("a drawing made by a newer app is left alone instead of being opened wrongly", async () => {
  device.saved.set(KEY, moon([barrel], { version: 2 }));
  await expect(drawings.loadDrawing(KEY)).rejects.toThrow(/newer/);
  expect(device.saved.get(KEY).version).toBe(2);
});

test("blank text and artifacts this app doesn't have are skipped, so the rest still opens", async () => {
  const blank = { id: "t", type: "text", text: " ", font: "serif", color: "#000000", x: 1, y: 1, size: 40, rw: 1, rh: 1 };
  device.saved.set(KEY, moon([{ ...barrel, id: "x", artifact: "gone" }, blank, barrel]));
  expect((await drawings.loadDrawing(KEY)).layers).toEqual([barrel]);
});
