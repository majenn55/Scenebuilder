import { expect, test } from "vitest";
import { ARTIFACTS, ERAS } from "./artifacts.js";
import {
  addArtifact, addEraserStroke, addStroke, addText, emptyHistory, historyReducer, isPalm, itemAt, layerItems,
  lineWidth, paintItems, paintPart, removeItems, scaleItems, shiftItems, updateItems,
} from "./drawing.js";

const line = (x1, y1, x2, y2) => ({ color: "#000000", points: [{ x: x1, y: y1, w: 3 }, { x: x2, y: y2, w: 3 }] });
const artifact = (id, x, y, size = 100) => ({ id, artifact: "barrel", color: "#A8713F", x, y, size });
const page = { width: 700, height: 450 };
const order = (layers) => layers.map(l => l.id);

test("every artifact belongs to a time period, has a name and a color, and is a real picture", () => {
  const listed = new Set(ERAS.flatMap(e => e.artifacts));
  expect([...listed].sort()).toEqual(Object.keys(ARTIFACTS).sort());
  for (const a of Object.values(ARTIFACTS)) {
    expect(a.label).toBeTruthy();
    expect(a.color).toMatch(/^#[0-9A-F]{6}$/i);
    expect(a.d).toMatch(/^M[\d\s.,a-z-]+$/i);
  }
});

test("lines join the top drawing, and start a new one above an artifact", () => {
  let layers = addStroke([], line(0, 0, 10, 10), "ink1");
  layers = addStroke(layers, line(5, 5, 9, 9), "unused");
  layers = addArtifact(layers, artifact("a", 50, 50));
  layers = addStroke(layers, line(40, 40, 60, 60), "ink2");
  expect(order(layers)).toEqual(["ink1", "a", "ink2"]);
  expect(layers[0].strokes).toHaveLength(2);
});

test("behind and in front skip things that don't overlap", () => {
  let layers = addStroke([], line(0, 50, 200, 50), "road"); // crosses the barrel, though neither end is inside it
  layers = addArtifact(layers, artifact("far", 500, 400));
  layers = addArtifact(layers, artifact("barrel", 100, 50));
  const behind = layerItems(layers, ["barrel"], "back");
  expect(order(behind)).toEqual(["barrel", "road", "far"]);
  expect(layerItems(behind, ["barrel"], "back")).toBe(behind);
  expect(order(layerItems(behind, ["barrel"], "front"))).toEqual(["road", "barrel", "far"]);
  expect(layerItems(layers, ["far"], "back")).toBe(layers);
});

test("the eraser rubs out lines on every layer but not artifacts", () => {
  let layers = addStroke([], line(0, 0, 10, 10), "ink1");
  layers = addArtifact(layers, artifact("a", 50, 50));
  layers = addStroke(layers, line(0, 0, 10, 10), "ink2");
  const erased = addEraserStroke(layers, line(0, 0, 10, 10));
  expect(erased[0].strokes[1].erase).toBe(true);
  expect(erased[1]).toBe(layers[1]);
  expect(erased[2].strokes[1].erase).toBe(true);
  const onlyArtifact = [layers[1]];
  expect(addEraserStroke(onlyArtifact, line(0, 0, 1, 1))).toBe(onlyArtifact);
});

test("artifacts can be picked, recolored, resized within limits and removed", () => {
  let layers = [artifact("low", 50, 50), artifact("high", 60, 60)].reduce(addArtifact, []);
  expect(itemAt(layers, 55, 55).id).toBe("high");
  expect(itemAt(layers, 5, 5).id).toBe("low");
  expect(itemAt(layers, 300, 300)).toBeUndefined();
  layers = updateItems(layers, ["low"], { color: "#C0392B" });
  expect(layers[0].color).toBe("#C0392B");
  expect(scaleItems(layers, ["low"], 100, page)[0].size).toBe(700);
  expect(scaleItems(layers, ["low"], 0.001, page)[0].size).toBeGreaterThan(20);
  expect(order(removeItems(layers, ["low"]))).toEqual(["high"]);
});

test("undo and redo cover artifact changes, and a change after undo starts fresh", () => {
  const change = (fn) => ({ type: "change", change: fn });
  let h = historyReducer(emptyHistory, change(l => addArtifact(l, artifact("a", 50, 50))));
  h = historyReducer(h, change(l => updateItems(l, ["a"], { color: "#C0392B" })));
  h = historyReducer(h, { type: "undo" });
  expect(h.steps[h.at][0].color).toBe("#A8713F");
  h = historyReducer(h, { type: "redo" });
  expect(h.steps[h.at][0].color).toBe("#C0392B");
  h = historyReducer(historyReducer(h, { type: "undo" }), change(l => removeItems(l, ["a"])));
  expect(h.steps).toHaveLength(3);
  expect(historyReducer(h, change(l => l))).toBe(h);
});

test("pressing harder with Apple Pencil draws thicker, and a resting hand is ignored", () => {
  expect(lineWidth(4, { pointerType: "pen", pressure: 0.9 })).toBeGreaterThan(lineWidth(4, { pointerType: "pen", pressure: 0.2 }));
  expect(lineWidth(4, { pointerType: "touch", pressure: 0 })).toBe(4);
  const touch = { pointerType: "touch", timeStamp: 1000 };
  expect(isPalm(touch, { down: true, last: 0 })).toBe(true);
  expect(isPalm(touch, { down: false, last: 900 })).toBe(true);
  expect(isPalm(touch, { down: false, last: -Infinity })).toBe(false);
  expect(isPalm({ pointerType: "pen", timeStamp: 1000 }, { down: true, last: 999 })).toBe(false);
});

test("items selected together move, resize and layer as a group", () => {
  const layers = [artifact("a", 100, 100), artifact("b", 300, 100, 50), artifact("c", 110, 110), artifact("d", 600, 400)].reduce(addArtifact, []);
  const moved = shiftItems(layers, ["a", "b"], -500, 20, page);
  expect(moved.slice(0, 2).map(l => [l.x, l.y])).toEqual([[0, 120], [200, 120]]); // stops at the edge, spacing kept
  expect(moved[3]).toBe(layers[3]);

  const [a, b] = scaleItems(layers, ["a", "b"], 1.5, page);
  expect([a.size, b.size]).toEqual([150, 75]);
  expect(b.x - a.x).toBeCloseTo(300);
  const small = scaleItems(layers, ["a", "b"], 0.01, page);
  expect(small[0].size / small[1].size).toBeCloseTo(2); // the group stops together, so proportions hold

  expect(order(layerItems(layers, ["a", "b"], "front"))).toEqual(["c", "a", "b", "d"]);
  expect(order(layerItems(layers, ["c", "d"], "back"))).toEqual(["c", "d", "a", "b"]); // the group stays in order
});

test("text is picked by its own wide box, and typing undoes in one step", () => {
  const words = { id: "t", text: "Hi", font: "serif", color: "#000000", x: 200, y: 100, size: 40, rw: 5, rh: 1 };
  expect(itemAt(addText([], words), 290, 100).id).toBe("t");
  expect(itemAt(addText([], words), 200, 140)).toBeUndefined();
  let h = historyReducer(emptyHistory, { type: "change", merge: "text-t", change: l => addText(l, words) });
  for (const text of ["T", "Te", "Tea"]) {
    h = historyReducer(h, { type: "change", merge: "text-t", change: l => updateItems(l, ["t"], { text }) });
  }
  expect(h.steps).toHaveLength(2);
  expect(h.steps[1][0].text).toBe("Tea");
});

test("parts of an artifact can be painted, and painting the whole thing starts over", () => {
  let layers = addArtifact([], artifact("a", 100, 100));
  layers = paintPart(layers, "a", 2, "#C0392B");
  layers = paintPart(layers, "a", 0, "#2980B9");
  expect(layers[0].parts).toEqual({ 0: "#2980B9", 2: "#C0392B" });
  expect(layers[0].color).toBe("#A8713F");
  layers = paintItems(layers, ["a"], "#27AE60");
  expect(layers[0].color).toBe("#27AE60");
  expect(layers[0].parts).toBeUndefined();
});
