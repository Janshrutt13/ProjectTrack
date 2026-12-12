import { parseBundle, type AnalysisBundle } from "../schemas/analysis";
const DB = "projecttrack-local";
async function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("analysis");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () =>
      reject(new Error("Browser storage is unavailable. Export JSON instead."));
  });
}
export async function saveLocal(bundle: AnalysisBundle) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("analysis", "readwrite");
      tx.objectStore("analysis").put(
        bundle,
        bundle.fixture ? "demo" : "current",
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(
          new Error(
            "Could not save analysis. Your browser storage may be full.",
          ),
        );
    });
  } finally {
    db.close();
  }
}
export async function loadLocal(demo = false) {
  const db = await database();
  try {
    return await new Promise<AnalysisBundle | null>((resolve, reject) => {
      const r = db
        .transaction("analysis")
        .objectStore("analysis")
        .get(demo ? "demo" : "current");
      r.onsuccess = () => {
        try {
          resolve(r.result ? parseBundle(r.result) : null);
        } catch {
          reject(
            new Error(
              "Saved analysis is incompatible. Import a valid bundle or clear local data.",
            ),
          );
        }
      };
      r.onerror = () => reject(new Error("Could not read local data."));
    });
  } finally {
    db.close();
  }
}
export async function clearLocal(demo = false) {
  const db = await database();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("analysis", "readwrite");
      tx.objectStore("analysis").delete(demo ? "demo" : "current");
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(new Error("Could not clear local storage."));
    });
  } finally {
    db.close();
  }
}
