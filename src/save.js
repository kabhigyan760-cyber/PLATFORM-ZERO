const KEY = "platform-zero-save-v1";
export function loadSave() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
}
export function writeSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...data, savedAt: Date.now() })); return true; }
  catch { return false; }
}
