export interface LocalGalleryItem {
  id: string;
  kind: 'sketch' | 'card' | 'beat';
  title: string;
  subtitle: string;
  dataUrl?: string;
  accent?: string;
  createdAtMs: number;
}

const LOCAL_GALLERY_KEY = 'madss_gallery_local_v1';
const MAX_LOCAL_ITEMS = 24;

export function loadLocalGallery(): LocalGalleryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_GALLERY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalGalleryItem(
  item: Omit<LocalGalleryItem, 'id' | 'createdAtMs'>
): LocalGalleryItem[] {
  if (typeof window === 'undefined') return [];
  const list = loadLocalGallery();
  const nextItem: LocalGalleryItem = {
    ...item,
    id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAtMs: Date.now(),
  };
  const next = [nextItem, ...list].slice(0, MAX_LOCAL_ITEMS);
  try {
    window.localStorage.setItem(LOCAL_GALLERY_KEY, JSON.stringify(next));
  } catch {
    // If quota is tight, keep fewer items
    try {
      window.localStorage.setItem(LOCAL_GALLERY_KEY, JSON.stringify(next.slice(0, 8)));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function deleteLocalGalleryItem(id: string): LocalGalleryItem[] {
  const next = loadLocalGallery().filter((it) => it.id !== id);
  try {
    window.localStorage.setItem(LOCAL_GALLERY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
