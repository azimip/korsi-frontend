/** Reads JSON from localStorage. Returns null if it is missing or unreadable. */
export function load<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/** Saves JSON to localStorage. `null` removes the key. */
export function save(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be blocked or full. The game still works, it just won't survive a refresh.
  }
}
