import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { APP_PREFERENCES_KEY, onDataRestored, withDataStorage } from '../backup/storage';
import { backdropScopes, backdropStorageKey, emptyBackdrop, isWidgetBackdrop, restoreBackdrop, type Backdrop, type BackdropChange, type BackdropScope } from './scopes';
import { readBackdrop, renderedBackdrop, writeBackdrop } from './storage';

type Backdrops = {
  backdrops: Record<BackdropScope, Backdrop>;
  loaded: boolean;
  updateBackdrop: (scope: BackdropScope, change: BackdropChange) => Promise<void>;
};
const empty = Object.fromEntries(backdropScopes.map((scope) => [scope, emptyBackdrop])) as Backdrops['backdrops'];

const BackdropContext = createContext<Backdrops | null>(null);

export function BackdropProvider({ children }: { children: ReactNode }) {
  const [backdrops, setBackdrops] = useState<Backdrops['backdrops']>(empty);
  const [loaded, setLoaded] = useState(false);
  const writing = useRef(new Set<BackdropScope>());
  const legacyWidgetEnabled = useRef(false);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const raw = await AsyncStorage.getItem(APP_PREFERENCES_KEY);
        if (raw) legacyWidgetEnabled.current = JSON.parse(raw)?.widget?.background === 'photo';
      } catch (error) {
        console.warn('Could not restore the previous widget background option', error);
      }
      const next = { ...empty };
      await Promise.all(backdropScopes.map(async (scope) => {
        try {
          next[scope] = await readBackdrop(scope, !isWidgetBackdrop(scope) || legacyWidgetEnabled.current);
        } catch (error) {
          console.warn('Could not restore calendar background', error);
        }
      }));
      if (active) {
        setBackdrops(next);
        setLoaded(true);
      }
    }
    const unsubscribe = onDataRestored((values) => {
      const restored = { ...empty };
      for (const scope of backdropScopes) {
        restored[scope] = renderedBackdrop(scope, restoreBackdrop(values.get(backdropStorageKey(scope)) ?? null, false));
      }
      setBackdrops(restored);
      setLoaded(true);
    });
    void withDataStorage(restore).catch((error: unknown) => {
      console.warn('Could not recover calendar backgrounds', error);
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  async function updateBackdrop(scope: BackdropScope, change: BackdropChange) {
    if (!loaded || writing.current.has(scope)) throw new Error('Calendar background storage is busy');
    writing.current.add(scope);
    try {
      await withDataStorage(async () => {
        const backdrop = await writeBackdrop(scope, change, !isWidgetBackdrop(scope) || legacyWidgetEnabled.current);
        setBackdrops((previous) => ({ ...previous, [scope]: backdrop }));
      });
    } finally {
      writing.current.delete(scope);
    }
  }

  return <BackdropContext.Provider value={{ backdrops, loaded, updateBackdrop }}>{children}</BackdropContext.Provider>;
}

export function useBackdrops() {
  const value = useContext(BackdropContext);
  if (!value) throw new Error('BackdropProvider is required');
  return value;
}
