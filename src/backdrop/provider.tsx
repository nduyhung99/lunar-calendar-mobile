import type { ImagePickerAsset } from 'expo-image-picker';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { backdropScopes, type BackdropScope } from './scopes';
import { readBackdrop, writeBackdrop } from './storage';

type Backdrops = {
  photos: Record<BackdropScope, string | null>;
  loaded: boolean;
  setPhoto: (scope: BackdropScope, asset: ImagePickerAsset | null) => Promise<void>;
};
const empty: Backdrops['photos'] = { month: null, day: null, widget: null };

const BackdropContext = createContext<Backdrops | null>(null);

export function BackdropProvider({ children }: { children: ReactNode }) {
  const [photos, setPhotos] = useState<Backdrops['photos']>(empty);
  const [loaded, setLoaded] = useState(false);
  const writing = useRef(new Set<BackdropScope>());

  useEffect(() => {
    let active = true;
    async function restore() {
      const next = { ...empty };
      await Promise.all(backdropScopes.map(async (scope) => {
        try {
          next[scope] = await readBackdrop(scope);
        } catch (error) {
          console.warn('Could not restore calendar background', error);
        }
      }));
      if (active) {
        setPhotos(next);
        setLoaded(true);
      }
    }
    void restore();
    return () => { active = false; };
  }, []);

  async function setPhoto(scope: BackdropScope, asset: ImagePickerAsset | null) {
    if (!loaded || writing.current.has(scope)) throw new Error('Calendar background storage is busy');
    writing.current.add(scope);
    try {
      const photo = await writeBackdrop(scope, asset);
      setPhotos((previous) => ({ ...previous, [scope]: photo }));
    } finally {
      writing.current.delete(scope);
    }
  }

  return <BackdropContext.Provider value={{ photos, loaded, setPhoto }}>{children}</BackdropContext.Provider>;
}

export function useBackdrops() {
  const value = useContext(BackdropContext);
  if (!value) throw new Error('BackdropProvider is required');
  return value;
}
