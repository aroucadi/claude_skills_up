/**
 * FOUNDRY Safe Storage Engine
 * Defensive in-memory storage fallback wrapper preventing QuotaExceededError
 * and SecurityError crashes in Safari Private Browsing mode and restricted environments.
 */

const inMemoryStorageFallback = new Map();

/**
 * Safely writes a value to localStorage or sessionStorage with in-memory fallback.
 * @param {'localStorage' | 'sessionStorage'} storageType
 * @param {string} key
 * @param {string} value
 * @returns {boolean} True if persisted to browser storage, false if backed by memory
 */
export function safeStorageSetItem(storageType, key, value) {
  try {
    if (typeof window !== 'undefined' && window[storageType]) {
      window[storageType].setItem(key, String(value));
      return true;
    }
  } catch (err) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(`[safeStorage] ${storageType}.setItem failed for "${key}":`, err?.name || err);
    }
  }
  inMemoryStorageFallback.set(`${storageType}:${key}`, String(value));
  return false;
}

/**
 * Safely retrieves a value from localStorage or sessionStorage with in-memory fallback.
 * @param {'localStorage' | 'sessionStorage'} storageType
 * @param {string} key
 * @returns {string | null}
 */
export function safeStorageGetItem(storageType, key) {
  try {
    if (typeof window !== 'undefined' && window[storageType]) {
      const val = window[storageType].getItem(key);
      if (val !== null) return val;
    }
  } catch (err) {
    if (typeof console !== 'undefined' && console.warn) {
      console.warn(`[safeStorage] ${storageType}.getItem failed for "${key}":`, err?.name || err);
    }
  }
  return inMemoryStorageFallback.get(`${storageType}:${key}`) ?? null;
}

/**
 * Safely removes a value from localStorage or sessionStorage and memory fallback.
 * @param {'localStorage' | 'sessionStorage'} storageType
 * @param {string} key
 */
export function safeStorageRemoveItem(storageType, key) {
  try {
    if (typeof window !== 'undefined' && window[storageType]) {
      window[storageType].removeItem(key);
    }
  } catch (err) {
    // Ignore error
  }
  inMemoryStorageFallback.delete(`${storageType}:${key}`);
}
