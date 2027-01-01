import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "./App.jsx";

const SECRET = "dragon-secret-1";
const drawings = (caption) => ({
  scenes: [],
  passport: ["moon-landing"],
  museum: [{
    id: "m1", sceneId: "moon-landing", sceneName: "Moon Landing", period: "1969",
    image: "data:image/png;base64,AAAA", stamps: [], caption, date: "2026-03-01T00:00:00.000Z",
  }],
});
const oldAccount = (id, displayName, username) => ({
  id, displayName, username, password: SECRET, role: "student", createdAt: "2026-03-01T00:00:00.000Z",
});

const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const read = (key) => JSON.parse(localStorage.getItem(key));
const everythingSaved = () => JSON.stringify({ ...localStorage });
const button = (name) => screen.getByRole("button", { name });
const tap = (name) => fireEvent.click(button(name));

function makeProfile(name) {
  tap("New Profile");
  fireEvent.change(screen.getByLabelText("What should we call you?"), { target: { value: name } });
  tap("Start Exploring");
}

beforeEach(() => {
  localStorage.clear();
  // jsdom has no matchMedia, which the app uses to spot phone-sized screens
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
});
afterEach(cleanup);

test("a new person makes a profile with only a name, and no password is saved", () => {
  render(<App />);
  tap("New Profile");
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(document.querySelector('input[type="password"]')).toBeNull();
  tap("Back");

  makeProfile("  Sam ");

  expect(screen.getByText("Sam")).toBeTruthy();
  expect(button("Switch profile")).toBeTruthy();
  expect(read("dth_users")).toHaveLength(1);
  expect(read("dth_users")[0].displayName).toBe("Sam");
  expect(everythingSaved()).not.toMatch(/password|username/i);
});

test("a profile needs a name that nobody else on the device has", () => {
  render(<App />);
  makeProfile("   ");
  expect(screen.getByRole("alert").textContent).toMatch(/Type a name/);
  cleanup();

  render(<App />);
  makeProfile("Sam");
  tap("Switch profile");
  makeProfile("sam");
  expect(screen.getByRole("alert").textContent).toMatch(/already a sam/);
  expect(read("dth_users")).toHaveLength(1);
});

test("tapping a profile opens that person's own drawings, and switching changes them", () => {
  save("dth_users", [{ id: "a1", displayName: "Sam" }, { id: "b2", displayName: "Ava" }]);
  save("dth_data_a1", drawings("Sam's moon"));
  save("dth_data_b2", drawings("Ava's moon"));
  render(<App />);

  tap("Open Sam");
  tap(/Museum/);
  expect(screen.getByText("Sam's moon")).toBeTruthy();
  expect(screen.queryByText("Ava's moon")).toBeNull();

  tap("Switch profile");
  tap("Open Ava");
  tap(/Museum/);
  expect(screen.getByText("Ava's moon")).toBeTruthy();
  expect(screen.queryByText("Sam's moon")).toBeNull();
});

test("the open profile is still open after the app restarts", () => {
  render(<App />);
  makeProfile("Sam");
  cleanup();
  render(<App />);
  expect(button("Switch profile")).toBeTruthy();
  expect(screen.getByText("Sam")).toBeTruthy();
});

test("old accounts lose their password and keep their id, drawings and progress", () => {
  const sam = oldAccount("a1", "Sam", "sam99");
  save("dth_users", [sam, oldAccount("b2", "Ava", "ava")]);
  save("dth_current_user", sam);
  save("dth_data_a1", drawings("Sam's moon"));
  save("dth_data_b2", drawings("Ava's moon"));
  const before = [localStorage.getItem("dth_data_a1"), localStorage.getItem("dth_data_b2")];
  expect(everythingSaved()).toContain(SECRET);

  render(<App />);

  expect(everythingSaved()).not.toContain(SECRET);
  expect(everythingSaved()).not.toMatch(/password|username/i);
  expect(read("dth_users").map(p => p.id)).toEqual(["a1", "b2"]);
  expect([localStorage.getItem("dth_data_a1"), localStorage.getItem("dth_data_b2")]).toEqual(before);

  tap(/Museum/); // Sam was signed in, so Sam's profile is already open
  expect(screen.getByText("Sam's moon")).toBeTruthy();
  tap("Switch profile");
  tap("Open Ava");
  tap(/Museum/);
  expect(screen.getByText("Ava's moon")).toBeTruthy();
});

test("two old accounts with the same name can still be told apart", () => {
  save("dth_users", [oldAccount("a1", "Sam", "sam99"), oldAccount("b2", "Sam", "sammy")]);
  render(<App />);
  expect(button("Open Sam (sam99)")).toBeTruthy();
  expect(button("Open Sam (sammy)")).toBeTruthy();
});

test("a damaged account list is cleared of passwords, and the signed-in person keeps their work", () => {
  localStorage.setItem("dth_users", `[{"id":"a1","password":"${SECRET}"`);
  save("dth_current_user", oldAccount("a1", "Sam", "sam99"));
  save("dth_data_a1", drawings("Sam's moon"));
  render(<App />);
  expect(everythingSaved()).not.toContain(SECRET);
  tap("Switch profile");
  tap("Open Sam");
  tap(/Museum/);
  expect(screen.getByText("Sam's moon")).toBeTruthy();
});

test("scenes are grouped by time period, oldest first", () => {
  render(<App />);
  makeProfile("Sam");
  const periods = screen.getAllByRole("heading", { level: 2 }).map(h => h.textContent);
  expect(periods).toEqual([
    "Ancient World", "Silk Road Trade", "Age of Exploration", "American Revolution",
    "Westward Expansion", "Civil War Era", "Early 1900s", "World War II", "Space Age",
  ]);
  expect(screen.getAllByText(/artifacts$/)).toHaveLength(10);
});

test("an artifact can be added from any time period, resized, recolored, undone and saved", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue("data:image/png;base64,AAAA");
  render(<App />);
  makeProfile("Sam");
  fireEvent.click(screen.getByText("Moon Landing"));
  tap("Add Lunar Module");
  expect(button("Move Lunar Module behind").disabled).toBe(true);
  tap("Make Lunar Module bigger");
  tap("Red");
  expect(button("Red").getAttribute("aria-pressed")).toBe("true");
  tap("Undo");
  expect(button("Red").getAttribute("aria-pressed")).toBe("false");
  tap("American Revolution");
  tap("Add Teapot");
  tap("Remove Teapot");
  expect(screen.queryByRole("button", { name: "Remove Teapot" })).toBeNull();
  tap("Show My Scene to the Historian");
  expect(screen.getByText(/you included Lunar Module/)).toBeTruthy();
  tap(/Save to My Museum/);
  const [profile] = read("dth_users");
  expect(read(`dth_data_${profile.id}`).museum[0].artifacts).toEqual(["Lunar Module"]);
  vi.restoreAllMocks();
});

test("text can be added, edited and given an Apple font, and blank text is cleaned up", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  render(<App />);
  makeProfile("Sam");
  fireEvent.click(screen.getByText("Moon Landing"));
  tap("Add text");
  const words = screen.getByLabelText("Your words");
  fireEvent.change(words, { target: { value: "One small step" } });
  tap("Chalkboard");
  expect(button("Chalkboard").getAttribute("aria-pressed")).toBe("true");
  tap("Make Text bigger");
  fireEvent.change(words, { target: { value: " " } });
  tap("Pencil");
  tap("Undo"); // brings back the blank text that was cleaned up
  expect(button("Undo").disabled).toBe(false);
  vi.restoreAllMocks();
});
