import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';
import { recordActivity } from './activity';
import { pos } from './pos';

/** The POS keeps jewellery and general merchandise ("hardgoods") in two tables with their own endpoints. */
export type ItemKind = 'jewelry' | 'hardgoods';

export type ItemImage = { url: string; isPrimary?: boolean };

export type Item = {
  _type: ItemKind;
  item_id: string;
  short_desc?: string | null;
  long_desc?: string | null;
  images?: ItemImage[] | string | null;
  status?: string | null;
  sellable_status?: string | null;
  item_price?: string | number | null;
  retail_price?: string | number | null;
  location?: string | null;
  category?: string | null;
  category_name?: string | null;
  serial_number?: string | null;
  exact_match?: boolean;
};

export type Location = { location_id: number; location: string; is_occupied?: boolean };
export type Store = { store_id: number; store_name: string; store_code?: string; address?: string; is_current_store?: boolean };

export function imagesOf(item: Pick<Item, 'images'> | undefined | null): ItemImage[] {
  const raw = item?.images;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((i) => i && i.url);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((i) => i && i.url) : [];
  } catch {
    return [];
  }
}

export function titleOf(item: Item | undefined | null) {
  return item?.short_desc?.trim() || item?.long_desc?.trim() || 'Untitled item';
}

export function priceOf(item: Item | undefined | null) {
  const n = Number(item?.retail_price ?? item?.item_price);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function kindLabel(kind: ItemKind) {
  return kind === 'jewelry' ? 'Jewellery' : 'Merchandise';
}

// ---------- Finding items ----------

/** Words, an item tag, a serial number or a scanned barcode. Best matches first. */
export function useItemSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: ['search', q],
    queryFn: () => pos<Item[]>(`/items/search?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 2,
    placeholderData: (prev) => prev,
  });
}

/** Looks up one scanned code. Returns the item only when the POS says it is an exact match. */
export async function findByCode(code: string): Promise<Item | null> {
  const found = await pos<Item[]>(`/items/search?q=${encodeURIComponent(code.trim())}`);
  return found.find((i) => i.exact_match) ?? null;
}

export function useItem(kind: ItemKind, id: string) {
  return useQuery({
    queryKey: ['item', kind, id],
    queryFn: async () => ({ ...(await pos<Item>(`/${kind}/${encodeURIComponent(id)}`)), _type: kind }) as Item,
    enabled: !!id,
  });
}

/** Items on hand with no photos yet: the photo to-do list. Reads a few pages of the newest stock. */
export function useNeedsPhotos() {
  return useQuery({
    queryKey: ['needs-photos'],
    queryFn: async () => {
      const pages = await Promise.all(
        [0, 1].map((page) =>
          pos<{ rows: Item[]; total: number }>(`/inventory/items?limit=100&page=${page}&exclude_status=SOLD,SCRAP,SCRAPPED,TRANSFERRED`),
        ),
      );
      const rows = pages.flatMap((p) => p.rows ?? []).filter(Boolean);
      return rows.filter((item) => imagesOf(item).length === 0);
    },
  });
}

// ---------- Photos ----------

export type Shot = { uri: string; width?: number; height?: number };

async function appendPhoto(form: FormData, shot: Shot, name: string) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(shot.uri)).blob();
    form.append('images', blob, name);
  } else {
    form.append('images', { uri: shot.uri, name, type: 'image/jpeg' } as any);
  }
}

/** Adds photos to an item in the POS. The first photo becomes the main photo if the item had none. */
export function useAddPhotos(kind: ItemKind, id: string, employeeId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ shots, before }: { shots: Shot[]; before: number }) => {
      const form = new FormData();
      for (let i = 0; i < shots.length; i++) await appendPhoto(form, shots[i], `${id}-${Date.now()}-${i + 1}.jpg`);
      const res = await pos<{ item: Item }>(`/${kind}/${encodeURIComponent(id)}/images`, { method: 'PUT', form });
      if (kind === 'jewelry' && employeeId) {
        // The POS website writes the same history line when photos are added there.
        const after = imagesOf(res.item).length;
        await pos('/jewelry/history', {
          body: {
            item_id: id,
            changed_fields: { images: { from: `${before} image(s)`, to: `${after} image(s) - Added ${shots.length} new image(s)` } },
            changed_by: employeeId,
            action: 'update',
            notes: `Image(s) added from the Evergreen Staff app`,
          },
        }).catch(() => {}); // the photos are saved either way
      }
      return res.item;
    },
    onSuccess: (item, { shots }) => {
      qc.setQueryData(['item', kind, id], { ...item, _type: kind });
      qc.invalidateQueries({ queryKey: ['needs-photos'] });
      qc.invalidateQueries({ queryKey: ['search'] });
      qc.invalidateQueries({ queryKey: ['quote-items'] });
      recordActivity({ kind: 'photos', count: shots.length, itemId: id, itemKind: kind, title: titleOf(item) });
    },
  });
}

// ---------- Moving items ----------

export function useLocations() {
  return useQuery({ queryKey: ['locations'], queryFn: () => pos<Location[]>('/storage-locations'), staleTime: 5 * 60_000 });
}

/** Moves one item to a case/shelf. Jewellery goes through its history endpoint so the move is on the item's record. */
export async function moveItem(item: Item, to: string, employeeId: number) {
  if (item._type === 'jewelry') {
    await pos('/jewelry/history', {
      body: {
        item_id: item.item_id,
        changed_by: employeeId,
        action: 'update',
        changed_fields: { location: { from: item.location ?? '', to } },
        notes: `Moved to ${to} with the Evergreen Staff app`,
      },
    });
  } else {
    await pos(`/hardgoods/${encodeURIComponent(item.item_id)}`, { method: 'PUT', body: { location: to } });
  }
}

// ---------- Stores ----------

export function useStores() {
  return useQuery({ queryKey: ['stores'], queryFn: () => pos<Store[]>('/stores'), staleTime: 5 * 60_000 });
}

export function useCurrentStore() {
  return useQuery({ queryKey: ['store'], queryFn: () => pos<Store>('/stores/current'), staleTime: 5 * 60_000 });
}

export function useSwitchStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (storeId: number) => pos<Store>(`/stores/${storeId}/set-current`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

// ---------- Quotes ----------

export type Quote = {
  quote_id: string;
  customer_name?: string | null;
  employee_name?: string | null;
  total_amount?: string | number | null;
  quote_type?: string | null;
  days_remaining?: number | null;
  created_at?: string;
};

export type QuoteItem = {
  item_id: string;
  item_price?: string | number | null;
  transaction_type?: string | null;
  inventory_type?: 'HG' | 'JW';
  short_desc?: string | null;
  long_desc?: string | null;
  description?: string | null;
  images?: ItemImage[] | string | null;
};

export function useQuotes(search: string) {
  const s = search.trim();
  return useQuery({
    queryKey: ['quotes', s],
    queryFn: () => pos<{ rows: Quote[]; total: number }>(`/quotes?limit=40${s ? `&search=${encodeURIComponent(s)}` : ''}`),
    placeholderData: (prev) => prev,
  });
}

export function useQuoteItems(quoteId: string) {
  return useQuery({
    queryKey: ['quote-items', quoteId],
    queryFn: () => pos<QuoteItem[]>(`/quotes/${encodeURIComponent(quoteId)}/items`),
  });
}
