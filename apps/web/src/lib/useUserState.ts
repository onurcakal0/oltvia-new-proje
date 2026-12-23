"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch, isAuthenticated } from './authFetch';
import { getCurrentUserId, userKey } from './session';

export type UserStateKey = 'daily_roadmap' | 'zkitap_history' | 'pdr_technique_counts';

const CACHE_KEYS: Record<UserStateKey, string> = {
  daily_roadmap: 'oltvia_daily_roadmap',
  zkitap_history: 'oltvia_zkitap_history',
  pdr_technique_counts: 'oltvia_pdr_technique_counts',
};

const MAX_ATTEMPTS = 4;

interface Entry {
  value: unknown;
  version: number;
}

async function fetchEntry(key: UserStateKey): Promise<Entry> {
  const res = await authFetch(`/api/v1/state-sync/entries/${key}`);
  if (!res.ok) throw new Error(`okuma ${res.status}`);
  return res.json();
}

/**
 * Hesaba bağlı kalıcı durum: her cihazda aynı değer görünür.
 *
 * Güncellemeler fonksiyon olarak verilir. Başka bir cihaz araya girdiyse backend 409
 * döner; güncel değer okunup aynı fonksiyon onun üzerine yeniden uygulanır. Böylece
 * hiçbir cihaz diğerinin yazdığını silmez.
 *
 * `parse` saklanan değeri doğrular; tanınmayan değerde `null` dönmelidir.
 */
export function useUserState<T>(
  key: UserStateKey,
  initial: T,
  parse: (raw: unknown) => T | null,
): [T, (updater: (prev: T) => T) => void] {
  const [value, setValue] = useState<T>(initial);
  const initialRef = useRef(initial);
  const parseRef = useRef(parse);
  const versionRef = useRef<number | null>(null);
  const serverRef = useRef<T>(initial);
  const pendingRef = useRef<Array<(prev: T) => T>>([]);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const show = useCallback(() => {
    const next = pendingRef.current.reduce((acc, fn) => fn(acc), serverRef.current);
    setValue(next);
    try {
      localStorage.setItem(userKey(CACHE_KEYS[key]), JSON.stringify(next));
    } catch {
      // Depolama kapalıysa yalnızca hızlı açılış kopyası eksik kalır
    }
  }, [key]);

  const pull = useCallback(async () => {
    const entry = await fetchEntry(key);
    versionRef.current = entry.version;
    serverRef.current = parseRef.current(entry.value) ?? initialRef.current;
  }, [key]);

  useEffect(() => {
    try {
      const cached = parseRef.current(JSON.parse(localStorage.getItem(userKey(CACHE_KEYS[key])) || 'null'));
      if (cached !== null) {
        serverRef.current = cached;
        setValue(cached);
      }
    } catch {
      // Bozuk kopya yok sayılır; asıl değer backend'den gelir
    }
    if (!isAuthenticated()) return;
    queueRef.current = queueRef.current
      .then(pull)
      .then(show)
      .catch((err) => console.warn(`[OLTVIA] ${key} okunamadı:`, err));
  }, [key, pull, show]);

  const update = useCallback(
    (updater: (prev: T) => T) => {
      const owner = getCurrentUserId();
      pendingRef.current.push(updater);
      show();
      if (!isAuthenticated()) return;

      queueRef.current = queueRef.current.then(async () => {
        try {
          for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            // Yazma sırasında hesap değiştiyse değer yeni hesaba yazılmaz
            if (getCurrentUserId() !== owner) return;
            if (versionRef.current === null) await pull();
            // Önceki başarısız yazmalar da bekleyenlerle birlikte yeniden denenir
            const batch = [...pendingRef.current];
            if (batch.length === 0) return;
            const next = batch.reduce((acc, fn) => fn(acc), serverRef.current);
            const res = await authFetch(`/api/v1/state-sync/entries/${key}`, {
              method: 'PUT',
              body: JSON.stringify({ value: next, base_version: versionRef.current }),
            });
            if (res.ok) {
              versionRef.current = (await res.json()).version;
              serverRef.current = next;
              pendingRef.current = pendingRef.current.filter((fn) => !batch.includes(fn));
              show();
              return;
            }
            if (res.status !== 409) throw new Error(`yazma ${res.status}`);
            versionRef.current = null;
          }
          throw new Error('sürüm çakışması çözülemedi');
        } catch (err) {
          console.warn(`[OLTVIA] ${key} kaydedilemedi:`, err);
        }
      });
    },
    [key, pull, show],
  );

  return [value, update];
}
