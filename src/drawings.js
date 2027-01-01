// The only place that reads or writes drawings. Each one is kept whole in the browser's IndexedDB, which has far
// more room than localStorage. When the app is wrapped for iPhone and iPad, only readOne and writeOne need to
// change, so drawings can move to the device's own files.
//
// A saved drawing is { version, id, profileId, sceneId, level, width, height, layers, updatedAt }, plus an image
// and "unfinished" once it's in the Museum. Layers are described in drawing.js, and their places only make sense
// on a canvas of the saved width and height. Saved layers name artifacts and number their painted parts, so never
// remove an artifact's id or change the order of its pieces.
import { ARTIFACTS } from "./artifacts.js";
import { isBlankText } from "./drawing.js";

const VERSION = 1;
const STORE = "drawings";

export const sceneKey = (profileId, sceneId) => `${profileId}/scene/${sceneId}`;
export const museumKey = (profileId, id) => `${profileId}/museum/${id}`;

export const newDrawing = ({ profileId, sceneId, width, height }) => ({
  version: VERSION,
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  profileId, sceneId, level: null, width, height, layers: [], updatedAt: new Date().toISOString(),
});

// ---- The device's storage ----

let database;
function openDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("drawn-to-history", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      request.result.onclose = () => { database = undefined; };
      resolve(request.result);
    };
  });
  return database;
}

async function runOnStore(mode, act) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = act(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}

// Safari can drop its connection while the app is in the background, so a failed try gets one fresh start.
async function withStore(mode, act) {
  try {
    return await runOnStore(mode, act);
  } catch {
    database = undefined;
    try {
      return await runOnStore(mode, act);
    } catch (error) {
      database = undefined;
      throw error;
    }
  }
}

const readOne = (key) => withStore("readonly", store => store.get(key));
const writeOne = (key, drawing) =>
  withStore("readwrite", store => drawing ? store.put(drawing, key) : store.delete(key));

// ---- Loading and saving ----

const unsaved = new Map(); // the newest version of each drawing that isn't safely on the device yet
const writing = new Map(); // the save under way for each drawing

export const isUnsaved = (key) => unsaved.has(key);

// Gives the saved drawing, or undefined if there isn't one. It fails rather than guess, because starting a blank
// drawing would save over the one that couldn't be read.
export async function loadDrawing(key) {
  const drawing = unsaved.has(key) ? unsaved.get(key) : await readOne(key);
  if (!drawing) return undefined;
  if (drawing.version > VERSION) throw new Error("This drawing was made by a newer version of the app.");
  return { ...drawing, layers: drawing.layers.filter(l => !isBlankText(l) && (l.type !== "artifact" || ARTIFACTS[l.artifact])) };
}

async function writeNewest(key) {
  try {
    while (unsaved.has(key)) {
      const newest = unsaved.get(key);
      await writeOne(key, newest);
      if (unsaved.get(key) === newest) unsaved.delete(key);
    }
  } finally {
    writing.delete(key);
  }
}

// Saves a drawing, or removes it when drawing is null. Changes that arrive during a save wait, and only the newest
// is written. If the device refuses, the promise fails and the drawing is kept in memory for another try.
export function saveDrawing(key, drawing) {
  unsaved.set(key, drawing);
  if (!writing.has(key)) writing.set(key, writeNewest(key));
  return writing.get(key);
}
