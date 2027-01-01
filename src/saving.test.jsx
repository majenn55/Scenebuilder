import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { fakeDeviceStorage } from "./fakeDeviceStorage.js";
import { button, makeProfile, showWideScreen, tap } from "./testHelpers.js";

const read = (key) => JSON.parse(localStorage.getItem(key));
const profileId = (name) => read("dth_users").find(p => p.displayName === name).id;
const museumOf = (name) => read(`dth_data_${profileId(name)}`).museum;
const onDevice = (name, scene = "moon-landing") => device.saved.get(`${profileId(name)}/scene/${scene}`);
const has = (name) => screen.queryByLabelText(name) !== null;
const canvas = () => screen.findByRole("img", { name: "Your drawing" });
const saved = () => screen.findByText("Saved");
let device;

// Opens the app as if it had been closed: everything it held in memory is gone.
async function startApp() {
  cleanup();
  vi.resetModules();
  const { default: App } = await import("./App.jsx");
  render(<App />);
}

async function openScene(title = "Moon Landing") {
  fireEvent.click(screen.getByText(title));
  await canvas();
}

// Adding an artifact leaves it selected, so its own buttons show which pieces are in the picture.
async function add(artifact) {
  tap(`Add ${artifact}`);
  await saved();
}
const tapPicture = async (x, y, more) => {
  const picture = await canvas();
  const at = { clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: "mouse", ...more };
  fireEvent.pointerDown(picture, at);
  fireEvent.pointerUp(picture, at);
};
// Selects whatever was placed in the middle of the picture, to prove that it can still be moved.
const pickMiddle = async () => {
  tap("Move");
  await tapPicture(350, 225);
};
async function saveToMuseum() {
  tap("Show My Scene to the Historian");
  tap(/Save to My Museum/);
  await screen.findByText("My History Museum");
}

beforeEach(async () => {
  localStorage.clear();
  showWideScreen();
  device = fakeDeviceStorage();
  vi.stubGlobal("indexedDB", device.indexedDB);
  vi.spyOn(Math, "random").mockReturnValue(0.5); // artifacts land in the exact middle
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AAAA");
  vi.spyOn(HTMLCanvasElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, width: 700, height: 450 });
  await startApp();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("1. every finished change saves by itself and shows Saved", async () => {
  makeProfile("Sam");
  await openScene();
  expect(screen.queryByText("Saved")).toBeNull();
  await add("Lunar Module");
  expect(onDevice("Sam").layers.map(l => l.artifact)).toEqual(["lunar_module"]);

  tap("Make Lunar Module bigger");
  const before = onDevice("Sam").layers[0].size;
  await waitFor(() => expect(onDevice("Sam").layers[0].size).toBeGreaterThan(before));

  tap("Pencil");
  await tapPicture(20, 30);
  await waitFor(() => expect(onDevice("Sam").layers[1].strokes).toHaveLength(1));
  tap("Undo");
  await waitFor(() => expect(onDevice("Sam").layers).toHaveLength(1));
});

test("2. leaving by any button keeps the drawing", async () => {
  makeProfile("Sam");
  for (const way of ["Scenes", "Museum", "Passport", /Back to Scenes/, "Switch profile"]) {
    await openScene();
    const count = onDevice("Sam")?.layers.length ?? 0;
    tap("Add Lunar Module");
    tap(way); // right away, without waiting for the save
    if (way === "Switch profile") tap("Open Sam");
    tap("Scenes");
    await openScene();
    await pickMiddle();
    expect(has("Remove Lunar Module")).toBe(true);
    await waitFor(() => expect(onDevice("Sam").layers).toHaveLength(count + 1));
    tap("Scenes");
  }
});

test("3. closing the app keeps the drawing", async () => {
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  await startApp();
  await openScene();
  await saved();
  await pickMiddle();
  expect(has("Remove Lunar Module")).toBe(true);
});

test("4. Keep drawing goes back from the Historian with everything movable, undo included", async () => {
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  tap("Show My Scene to the Historian");
  expect(screen.getByText(/you included Lunar Module/)).toBeTruthy();
  tap("Keep drawing");
  expect(screen.queryByText("The Historian")).toBeNull();
  expect(button("Remove Lunar Module")).toBeTruthy();
  tap("Undo");
  expect(has("Remove Lunar Module")).toBe(false);
});

test("5. a Museum picture can be continued, and keeps its caption and date", async () => {
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  await saveToMuseum();
  const [first] = museumOf("Sam");
  expect(onDevice("Sam")).toBeUndefined(); // the scene is ready for a new drawing
  fireEvent.click(screen.getByText("Click to add a caption..."));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "One small step" } });
  tap("Save");

  await startApp();
  tap("Museum");
  tap("Keep drawing Moon Landing");
  await canvas();
  await pickMiddle();
  expect(has("Remove Lunar Module")).toBe(true);
  await add("Earth");
  tap("Museum");
  expect(await screen.findByText(/newer changes/)).toBeTruthy();

  tap("Keep drawing Moon Landing");
  await canvas();
  HTMLCanvasElement.prototype.toDataURL.mockReturnValue("data:image/png;base64,BBBB");
  await saveToMuseum();
  expect(museumOf("Sam")).toEqual([{ ...first, caption: "One small step", artifacts: ["Lunar Module", "Earth"] }]);
  await waitFor(() => expect(screen.getByAltText("Moon Landing").src).toContain("BBBB"));
  expect(screen.queryByText(/newer changes/)).toBeNull();
});

test("6. Start over asks first, clears only this scene, and can be undone", async () => {
  makeProfile("Sam");
  await openScene("The Boston Tea Party");
  await add("Teapot");
  tap("Scenes");
  await openScene();
  expect(button("Start over").disabled).toBe(true);
  await add("Lunar Module");
  tap("Start over");
  tap("No, keep it");
  expect(onDevice("Sam").layers).toHaveLength(1);
  tap("Start over");
  tap("Yes, clear it");
  await waitFor(() => expect(onDevice("Sam").layers).toHaveLength(0));
  expect(onDevice("Sam", "boston-tea-party").layers).toHaveLength(1);
  tap("Undo");
  await waitFor(() => expect(onDevice("Sam").layers).toHaveLength(1));
});

test("7. two profiles never see each other's drawings", async () => {
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  tap("Switch profile");
  makeProfile("Ava");
  await openScene();
  await pickMiddle();
  expect(has("Remove Lunar Module")).toBe(false);
  await add("Earth");
  expect(onDevice("Sam").layers.map(l => l.artifact)).toEqual(["lunar_module"]);
  expect(onDevice("Ava").layers.map(l => l.artifact)).toEqual(["earth"]);
});

test("8. on a full device the app says so, keeps the drawing, and saves it when there's room", async () => {
  makeProfile("Sam");
  await openScene();
  device.full = true;
  tap("Add Lunar Module");
  expect((await screen.findByRole("alert")).textContent).toMatch(/still here.*isn't saved yet/);
  expect(button("Remove Lunar Module")).toBeTruthy();

  tap("Museum"); // leaving doesn't lose it either
  tap("Scenes");
  await openScene();
  await pickMiddle();
  expect(has("Remove Lunar Module")).toBe(true);
  await screen.findByRole("alert");

  tap("Show My Scene to the Historian");
  tap(/Save to My Museum/);
  expect(await screen.findByText(/isn't in the Museum yet/)).toBeTruthy();
  expect(museumOf("Sam")).toEqual([]);
  tap("Keep drawing");

  device.full = false;
  tap("Try again");
  await saved();
  expect(onDevice("Sam").layers).toHaveLength(1);
  await saveToMuseum();
  expect(museumOf("Sam")).toHaveLength(1);
});

test("8b. if only the Museum list is full, the picture waits on the drawing screen", async () => {
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("full", "QuotaExceededError"); });
  tap("Show My Scene to the Historian");
  tap(/Save to My Museum/);
  expect(await screen.findByText(/isn't in the Museum yet/)).toBeTruthy();
  expect(onDevice("Sam").layers).toHaveLength(1);
  setItem.mockRestore();
  tap(/Save to My Museum/);
  await screen.findByText("My History Museum");
  expect(museumOf("Sam")).toHaveLength(1);
});

test("9. pictures from earlier versions still show, unchanged, and can't be drawn on", async () => {
  makeProfile("Sam");
  const key = `dth_data_${profileId("Sam")}`;
  const old = {
    id: "m1", sceneId: "moon-landing", sceneName: "Moon Landing", period: "1969", caption: "My old moon",
    image: "data:image/png;base64,OLD1", stamps: [{ icon: "\u{1F680}", label: "Rocket" }], date: "2026-03-01T00:00:00.000Z",
  };
  localStorage.setItem(key, JSON.stringify({ scenes: [], passport: ["moon-landing"], museum: [old] }));
  await startApp();
  tap("Museum");
  expect(screen.getByAltText("Moon Landing").src).toContain("OLD1");
  expect(screen.getByText("\u{1F680}")).toBeTruthy();
  expect(screen.queryByText("Keep drawing")).toBeNull();

  tap("Scenes");
  await openScene();
  await add("Earth");
  await saveToMuseum();
  expect(museumOf("Sam")).toHaveLength(2);
  expect(museumOf("Sam")[1]).toEqual(old);
  expect(read(key).passport).toEqual(["moon-landing"]);
});

test("10. a drawing made on a phone opens on a tablet with every piece in place", async () => {
  vi.stubGlobal("innerWidth", 393);
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  const phone = onDevice("Sam");
  expect([phone.width, phone.height]).toEqual([357, 350]);

  vi.stubGlobal("innerWidth", 1180);
  await startApp();
  await openScene();
  expect((await canvas()).style.aspectRatio).toBe("357 / 350");
  await pickMiddle(); // the middle of what's on screen is still the middle of the picture
  expect(has("Remove Lunar Module")).toBe(true);
  tap("Make Lunar Module smaller");
  await waitFor(() => expect(onDevice("Sam").layers[0].size).toBeLessThan(phone.layers[0].size));
  expect(onDevice("Sam")).toMatchObject({ id: phone.id, width: 357, height: 350 });
});

test("a drawing that can't be read is never replaced by a blank one", async () => {
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  await startApp();
  device.broken = true;
  fireEvent.click(screen.getByText("Moon Landing"));
  const message = await screen.findByRole("alert");
  expect(message.textContent).toMatch(/Nothing has been erased/);
  expect(screen.queryByRole("img", { name: "Your drawing" })).toBeNull();
  device.broken = false;
  fireEvent.click(within(message).getByText(/try that again/));
  await canvas();
  expect(onDevice("Sam").layers).toHaveLength(1);
});

test("with Apple Pencil, a resting hand doesn't paint, and a finger still can", async () => {
  vi.stubGlobal("Path2D", class { addPath() {} });
  const context = new Proxy({}, { get: (_, name) => name === "isPointInPath" ? () => true : () => ({ width: 10 }), set: () => true });
  HTMLCanvasElement.prototype.getContext.mockReturnValue(context);
  makeProfile("Sam");
  await openScene();
  await add("Lunar Module");
  tap("Paint");
  tap("Whole thing");
  tap("Red");
  const picture = await canvas();
  const at = { clientX: 350, clientY: 225, isPrimary: true };
  const color = () => onDevice("Sam").layers[0].color;
  const plain = color();

  // The hand lands on the artifact first, then the Pencil taps an empty corner, then the hand lifts.
  fireEvent.pointerDown(picture, { ...at, pointerId: 2, pointerType: "touch" });
  fireEvent.pointerDown(picture, { ...at, clientX: 5, clientY: 5, pointerId: 3, pointerType: "pen" });
  fireEvent.pointerUp(picture, { ...at, clientX: 5, clientY: 5, pointerId: 3, pointerType: "pen" });
  fireEvent.pointerUp(picture, { ...at, pointerId: 2, pointerType: "touch" });
  await saved();
  expect(color()).toBe(plain);

  fireEvent.pointerDown(picture, { ...at, pointerId: 4, pointerType: "pen" });
  await waitFor(() => expect(color()).toBe("#C0392B"));
  fireEvent.pointerUp(picture, { ...at, pointerId: 4, pointerType: "pen" });

  await startApp();
  await openScene();
  tap("Paint");
  tap("Whole thing");
  tap("Blue");
  await tapPicture(350, 225, { pointerType: "touch" });
  await waitFor(() => expect(color()).toBe("#2980B9"));
});
