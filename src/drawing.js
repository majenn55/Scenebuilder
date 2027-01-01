// The picture is a list of layers, back to front. A layer is either
//   { id, type: "ink", strokes: [{ erase, color, points: [{ x, y, w }] }] }
//   { id, type: "artifact", artifact, color, x, y, size }   (x, y is the center; size is width and height)
//     An artifact can also have parts: { [piece number]: color } for pieces painted on their own.
//   { id, type: "text", text, font, color, x, y, size, rw, rh }   (size is the letter size; rw and rh are
//                                                            the width and height of the words per unit of size)
// Artifacts and text are "items": people can select, move, resize, recolor and layer them.
// Every function here returns a new list, or the same list when nothing changed.
import { ARTIFACTS } from "./artifacts.js";

export const ARTIFACT_BOX = 512;
export const MIN_ARTIFACT = 36;
const LINE = "#2B2B33";
const LIGHT_LINE = "#F4F1EA";
const OUTLINE = 14;

const MIN_TEXT = 14;
const MAX_TEXT = 200;
const LINE_HEIGHT = 1.25;

const isItem = (layer) => layer.type !== "ink";

// Dark artifacts get light line work so their details still show.
export function lineColorFor(color) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 75 ? LIGHT_LINE : LINE;
}

// ---- Changing the layers ----

export function addStroke(layers, stroke, id) {
  const top = layers[layers.length - 1];
  if (top?.type === "ink") return [...layers.slice(0, -1), { ...top, strokes: [...top.strokes, stroke] }];
  return [...layers, { id, type: "ink", strokes: [stroke] }];
}

// Erasing rubs out drawing on every layer but leaves artifacts whole.
export function addEraserStroke(layers, stroke) {
  if (!layers.some(l => l.type === "ink")) return layers;
  return layers.map(l => l.type === "ink" ? { ...l, strokes: [...l.strokes, { ...stroke, erase: true }] } : l);
}

export const addArtifact = (layers, artifact) => [...layers, { ...artifact, type: "artifact" }];
export const addText = (layers, text) => [...layers, { ...text, type: "text" }];
export const removeItems = (layers, ids) => layers.filter(l => !ids.includes(l.id));
export const updateItems = (layers, ids, change) => layers.map(l => ids.includes(l.id) ? { ...l, ...change } : l);
// Painting a whole item replaces any colors its parts had.
export const paintItems = (layers, ids, color) => updateItems(layers, ids, { color, parts: undefined });
export const paintPart = (layers, id, part, color) =>
  layers.map(l => l.id === id ? { ...l, parts: { ...l.parts, [part]: color } } : l);
export const isBlankText = (layer) => layer.type === "text" && !layer.text.trim();

export function boxOf({ x, y, size, rw = 1, rh = 1 }) {
  const w = size * rw / 2;
  const h = size * rh / 2;
  return { left: x - w, right: x + w, top: y - h, bottom: y + h };
}
const boxesTouch = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const isInside = (box, x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;

// The box around several items, with its center.
export function groupBox(items) {
  const boxes = items.map(boxOf);
  const box = {
    left: Math.min(...boxes.map(b => b.left)), right: Math.max(...boxes.map(b => b.right)),
    top: Math.min(...boxes.map(b => b.top)), bottom: Math.max(...boxes.map(b => b.bottom)),
  };
  return { ...box, x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Moves items together. They stop as a group at the edge, so nobody loses one off the picture.
export function shiftItems(layers, ids, dx, dy, { width, height }) {
  const items = layers.filter(l => ids.includes(l.id));
  const within = (d, key, end) => clamp(d, -Math.min(...items.map(i => i[key])), end - Math.max(...items.map(i => i[key])));
  const x = within(dx, "x", width);
  const y = within(dy, "y", height);
  return layers.map(l => ids.includes(l.id) ? { ...l, x: l.x + x, y: l.y + y } : l);
}

// Resizes items together around their shared center. Everything gets the same factor, so shapes and spacing
// keep their proportions, and the whole group stops when any one item reaches its limit.
export function scaleItems(layers, ids, factor, { width, height }) {
  const items = layers.filter(l => ids.includes(l.id));
  const center = groupBox(items);
  let low = 0;
  let high = Infinity;
  items.forEach(i => {
    const [min, max] = i.type === "text" ? [MIN_TEXT, MAX_TEXT] : [MIN_ARTIFACT, Math.max(width, height)];
    low = Math.max(low, min / i.size);
    high = Math.min(high, max / i.size);
    [["x", width], ["y", height]].forEach(([key, end]) => {
      const away = i[key] - center[key];
      if (away > 0.01) high = Math.min(high, (end - center[key]) / away);
      if (away < -0.01) high = Math.min(high, center[key] / -away);
    });
  });
  const f = clamp(factor, Math.min(low, 1), Math.max(high, 1));
  if (Math.abs(f - 1) < 0.001) return layers;
  return layers.map(l => ids.includes(l.id)
    ? { ...l, size: l.size * f, x: center.x + (l.x - center.x) * f, y: center.y + (l.y - center.y) * f } : l);
}

function touches(box, layer) {
  if (isItem(layer)) return boxesTouch(box, boxOf(layer));
  return layer.strokes.some(({ erase, points }) => !erase && points.some((p, i) => {
    const q = points[i - 1] || p;
    const pad = p.w / 2;
    return boxesTouch(box, {
      left: Math.min(p.x, q.x) - pad, right: Math.max(p.x, q.x) + pad,
      top: Math.min(p.y, q.y) - pad, bottom: Math.max(p.y, q.y) + pad,
    });
  }));
}

// Moves items past the next thing they actually overlap, so every tap makes a change people can see.
// Items selected together keep their own order.
export function layerItems(layers, ids, direction) {
  // Work front to back or back to front with the same steps by flipping the list.
  const list = direction === "front" ? layers : [...layers].reverse();
  const chosen = (l) => ids.includes(l.id);
  const to = list.findIndex((l, j) => !chosen(l) && list.slice(0, j).some(m => chosen(m) && touches(boxOf(m), l)));
  if (to < 0) return layers;
  const before = list.slice(0, to + 1);
  const next = [...before.filter(l => !chosen(l)), ...before.filter(chosen), ...list.slice(to + 1)];
  return direction === "front" ? next : next.reverse();
}

export const itemAt = (layers, x, y) => layers.findLast(l => isItem(l) && isInside(boxOf(l), x, y));

// ---- Undo and redo ----

const MAX_STEPS = 60;
export const emptyHistory = { steps: [[]], at: 0 };
export function historyReducer(state, action) {
  if (action.type === "undo") return state.at > 0 ? { steps: state.steps, at: state.at - 1 } : state;
  if (action.type === "redo") return state.at < state.steps.length - 1 ? { steps: state.steps, at: state.at + 1 } : state;
  const now = state.steps[state.at];
  // Changes with the same merge key, like typing one piece of text, undo as a single step.
  const merging = action.merge && action.merge === state.merge && state.at > 0;
  const next = action.change(now);
  if (next === now) return state;
  const steps = [...state.steps.slice(0, state.at + (merging ? 0 : 1)), next].slice(-MAX_STEPS);
  return { steps, at: steps.length - 1, merge: action.merge };
}

// ---- Painting ----

const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// Draws the smooth curve that ends halfway to point i, so a live line and a saved line match.
export function paintSegment(ctx, points, i) {
  const from = points[i - 1];
  const to = points[i];
  const start = i > 1 ? middle(points[i - 2], from) : from;
  const end = middle(from, to);
  ctx.lineWidth = (from.w + to.w) / 2;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(from.x, from.y, end.x, end.y);
  ctx.stroke();
}

export function setUpStroke(ctx, stroke) {
  ctx.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
  ctx.strokeStyle = ctx.fillStyle = stroke.erase ? "#000000" : stroke.color;
  ctx.lineCap = ctx.lineJoin = "round";
}

export function paintDot(ctx, { x, y, w }) {
  ctx.beginPath();
  ctx.arc(x, y, w / 2, 0, Math.PI * 2);
  ctx.fill();
}

function paintStroke(ctx, stroke) {
  const { points } = stroke;
  ctx.save();
  setUpStroke(ctx, stroke);
  paintDot(ctx, points[0]);
  for (let i = 1; i < points.length; i++) paintSegment(ctx, points, i);
  if (points.length > 1) {
    const last = points[points.length - 1];
    const end = middle(points[points.length - 2], last);
    ctx.lineWidth = last.w;
    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
  ctx.restore();
}

export const artifactPieces = (d) => d.split(/(?=M)/);

const paths = new Map();
function pathsFor(artifact) {
  if (!paths.has(artifact)) {
    const { d } = ARTIFACTS[artifact];
    const shapes = artifactPieces(d);
    const pieces = shapes.map(p => new Path2D(p));
    const starts = shapes.map(p => p.match(/-?[\d.]+/g).slice(0, 2).map(Number));
    // Which pieces sit inside which, so painting a wall leaves its windows alone.
    const holders = starts.map(([x, y], i) => pieces.map((_, j) => j).filter(j => j !== i && getScratch().isPointInPath(pieces[j], x, y)));
    const areas = pieces.map((piece, i) => {
      const area = new Path2D(piece);
      pieces.forEach((inner, j) => {
        if (holders[j].includes(i) && holders[j].length === holders[i].length + 1) area.addPath(inner);
      });
      return area;
    });
    paths.set(artifact, { whole: new Path2D(d), pieces, areas, depths: holders.map(h => h.length) });
  }
  return paths.get(artifact);
}

// The piece of an artifact at a point, or -1. Looks a little way around the point, since fingers are wide.
export function partAt({ artifact, x, y, size }, px, py) {
  const { areas, depths } = pathsFor(artifact);
  const scale = ARTIFACT_BOX / size;
  for (const reach of [0, 5, 10]) {
    for (const [dx, dy] of reach ? [[0, -1], [1, 0], [0, 1], [-1, 0]] : [[0, 0]]) {
      const ax = (px + dx * reach - x) * scale + ARTIFACT_BOX / 2;
      const ay = (py + dy * reach - y) * scale + ARTIFACT_BOX / 2;
      const hits = areas.map((_, i) => i).filter(i => getScratch().isPointInPath(areas[i], ax, ay, "evenodd"));
      if (hits.length > 0) return hits.reduce((a, b) => depths[b] > depths[a] ? b : a);
    }
  }
  return -1;
}

function paintArtifact(ctx, { artifact, color, parts, x, y, size }) {
  const { whole, pieces, areas } = pathsFor(artifact);
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / ARTIFACT_BOX, size / ARTIFACT_BOX);
  ctx.fillStyle = ctx.strokeStyle = lineColorFor(color);
  ctx.lineWidth = OUTLINE;
  ctx.lineJoin = "round";
  pieces.forEach(p => { ctx.fill(p); ctx.stroke(p); });
  ctx.fillStyle = color;
  ctx.fill(whole);
  ctx.lineWidth = OUTLINE / 2;
  Object.entries(parts || {}).forEach(([i, partColor]) => {
    ctx.fillStyle = partColor;
    ctx.fill(areas[i], "evenodd");
    ctx.stroke(pieces[i]);
  });
  ctx.restore();
}

// A small hidden canvas for measuring words and finding pieces. Null where canvas isn't supported.
let scratch;
function getScratch() {
  scratch ??= document.createElement("canvas").getContext("2d");
  return scratch;
}

const fontAt = (size, font) => `${size}px ${font}`;

// The width and height of some words for each unit of letter size.
export function measureText(text, font) {
  const measuring = getScratch();
  const lines = text.split("\n");
  let widest = Math.max(...lines.map(l => l.length)) * 0.55;
  if (measuring) {
    measuring.font = fontAt(100, font);
    widest = Math.max(...lines.map(l => measuring.measureText(l).width)) / 100;
  }
  return { rw: Math.max(widest, 0.5) + 0.2, rh: lines.length * LINE_HEIGHT };
}

function paintText(ctx, { text, font, color, x, y, size }) {
  const lines = text.split("\n");
  ctx.save();
  ctx.font = fontAt(size, font);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * size * LINE_HEIGHT));
  ctx.restore();
}

export function newSurface(width, height, scale) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")?.scale(scale, scale);
  return canvas;
}

// Keeps one painted picture per ink layer, so moving an artifact doesn't redraw every pencil line.
export function createInkCache(width, height, scale) {
  const saved = new Map();
  return {
    get(layer) {
      let entry = saved.get(layer.id);
      const done = entry?.strokes.length ?? 0;
      const canAdd = entry && done <= layer.strokes.length && entry.strokes[done - 1] === layer.strokes[done - 1];
      if (!canAdd) entry = { canvas: newSurface(width, height, scale), strokes: [] };
      const ctx = entry.canvas.getContext("2d");
      layer.strokes.slice(entry.strokes.length).forEach(s => paintStroke(ctx, s));
      entry.strokes = layer.strokes;
      saved.set(layer.id, entry);
      return entry.canvas;
    },
    keepOnly(layers) {
      const ids = new Set(layers.map(l => l.id));
      for (const id of saved.keys()) if (!ids.has(id)) saved.delete(id);
    },
  };
}

// inkFor(layer) returns the painted canvas for an ink layer.
export function paintPicture(ctx, layers, { width, height, paper, inkFor }) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  layers.forEach(layer => {
    if (layer.type === "artifact") paintArtifact(ctx, layer);
    else if (layer.type === "text") paintText(ctx, layer);
    else ctx.drawImage(inkFor(layer), 0, 0, width, height);
  });
}

// ---- Apple Pencil, finger and mouse ----

// Apple Pencil presses vary the line from thin to thick. Fingers and mice draw an even line.
export function lineWidth(base, { pointerType, pressure }) {
  return pointerType === "pen" ? base * (0.35 + 1.3 * pressure) : base;
}

// A hand resting on the screen while someone draws with a Pencil shows up as touches. Ignore those.
const PALM_WAIT = 700;
export const isPalm = (event, pen) => event.pointerType === "touch" && (pen.down || event.timeStamp - pen.last < PALM_WAIT);
