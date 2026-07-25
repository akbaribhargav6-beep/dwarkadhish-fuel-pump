import { useEffect, useState, useCallback } from 'react';

/**
 * Autosaves form state to localStorage under `key` on every change, and
 * loads any existing draft on mount. Call clearDraft() after a successful
 * submit so the next visit starts fresh (per spec: drafts are temporary,
 * the DB row is the permanent record once submitted).
 */
export function useLocalDraft(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? { ...initialValue, ...JSON.parse(raw) } : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  const clearDraft = useCallback(() => {
    localStorage.removeItem(key);
    setValue(initialValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return [value, setValue, clearDraft];
}
