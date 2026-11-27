import { useCallback, useEffect, useState } from 'react';

export const MEDIA_FAVORITES_STORAGE_KEY = 'ia_media_favorites_v1';
export const MEDIA_FAVORITES_UPDATED_EVENT = 'ia-media-favorites-updated';

export interface MediaFavoritesState {
  videoIds: string[];
  ebookIds: string[];
  savedAt: Record<string, string>;
}

const EMPTY_STATE: MediaFavoritesState = {
  videoIds: [],
  ebookIds: [],
  savedAt: {},
};

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

export function loadMediaFavorites(): MediaFavoritesState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(MEDIA_FAVORITES_STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<MediaFavoritesState>;
    const videoIds = isStringArray(parsed.videoIds)
      ? Array.from(new Set(parsed.videoIds))
      : [];
    const ebookIds = isStringArray(parsed.ebookIds)
      ? Array.from(new Set(parsed.ebookIds))
      : [];
    const savedAt =
      parsed.savedAt && typeof parsed.savedAt === 'object'
        ? (parsed.savedAt as Record<string, string>)
        : {};
    return { videoIds, ebookIds, savedAt };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveMediaFavorites(next: MediaFavoritesState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MEDIA_FAVORITES_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(MEDIA_FAVORITES_UPDATED_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export function toggleFavoriteVideo(videoId: string): boolean {
  const current = loadMediaFavorites();
  const exists = current.videoIds.includes(videoId);
  const key = `video:${videoId}`;
  const nextSavedAt = { ...current.savedAt };

  let nextVideoIds: string[];
  if (exists) {
    nextVideoIds = current.videoIds.filter((id) => id !== videoId);
    delete nextSavedAt[key];
  } else {
    nextVideoIds = [videoId, ...current.videoIds];
    nextSavedAt[key] = new Date().toISOString();
  }

  saveMediaFavorites({
    ...current,
    videoIds: nextVideoIds,
    savedAt: nextSavedAt,
  });
  return !exists;
}

export function toggleFavoriteEbook(ebookId: string): boolean {
  const current = loadMediaFavorites();
  const exists = current.ebookIds.includes(ebookId);
  const key = `ebook:${ebookId}`;
  const nextSavedAt = { ...current.savedAt };

  let nextEbookIds: string[];
  if (exists) {
    nextEbookIds = current.ebookIds.filter((id) => id !== ebookId);
    delete nextSavedAt[key];
  } else {
    nextEbookIds = [ebookId, ...current.ebookIds];
    nextSavedAt[key] = new Date().toISOString();
  }

  saveMediaFavorites({
    ...current,
    ebookIds: nextEbookIds,
    savedAt: nextSavedAt,
  });
  return !exists;
}

export function clearMediaFavorites(scope: 'all' | 'videos' | 'ebooks' = 'all'): void {
  const current = loadMediaFavorites();
  const nextSavedAt = { ...current.savedAt };

  if (scope === 'all') {
    saveMediaFavorites(EMPTY_STATE);
    return;
  }

  if (scope === 'videos') {
    for (const id of current.videoIds) {
      delete nextSavedAt[`video:${id}`];
    }
    saveMediaFavorites({
      ...current,
      videoIds: [],
      savedAt: nextSavedAt,
    });
    return;
  }

  for (const id of current.ebookIds) {
    delete nextSavedAt[`ebook:${id}`];
  }
  saveMediaFavorites({
    ...current,
    ebookIds: [],
    savedAt: nextSavedAt,
  });
}

export function useMediaFavorites() {
  const [state, setState] = useState<MediaFavoritesState>(() => loadMediaFavorites());

  useEffect(() => {
    const sync = () => setState(loadMediaFavorites());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === MEDIA_FAVORITES_STORAGE_KEY || event.key === null) {
        sync();
      }
    };

    window.addEventListener(MEDIA_FAVORITES_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(MEDIA_FAVORITES_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const isVideoFavorite = useCallback(
    (videoId: string) => state.videoIds.includes(videoId),
    [state.videoIds]
  );

  const isEbookFavorite = useCallback(
    (ebookId: string) => state.ebookIds.includes(ebookId),
    [state.ebookIds]
  );

  const toggleVideo = useCallback((videoId: string) => toggleFavoriteVideo(videoId), []);
  const toggleEbook = useCallback((ebookId: string) => toggleFavoriteEbook(ebookId), []);
  const clear = useCallback(
    (scope: 'all' | 'videos' | 'ebooks' = 'all') => clearMediaFavorites(scope),
    []
  );

  return {
    videoIds: state.videoIds,
    ebookIds: state.ebookIds,
    savedAt: state.savedAt,
    totalCount: state.videoIds.length + state.ebookIds.length,
    isVideoFavorite,
    isEbookFavorite,
    toggleVideo,
    toggleEbook,
    clear,
  };
}
