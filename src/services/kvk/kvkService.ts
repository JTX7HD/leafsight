/**
 * Krishi Vigyan Kendra (KVK) list: names and addresses from ICAR's state pages, positions worked out from the
 * address (scripts/build_kvk_data.py). Most positions are approximate, so `precision` is always shown to the farmer.
 */
import type { LatLon } from '../../utils/location';

/** exact: mapped on OpenStreetMap. pin: middle of the PIN code area. district: middle of the district. none: not placed on the map. */
export type KvkPrecision = 'exact' | 'pin' | 'district' | 'none';

export interface Kvk {
  id: number;
  place: string;
  state: string;
  address: string;
  lat?: number;
  lon?: number;
  precision: KvkPrecision;
}

export interface NearKvk extends Kvk { km: number }

let list: Promise<Kvk[]> | null = null;

export function loadKvks(): Promise<Kvk[]> {
  list ??= fetch('/data/kvk.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<{ kvks: Kvk[] }>;
    })
    .then((d) => d.kvks)
    .catch((e) => {
      list = null; // let the next try download again
      throw e;
    });
  return list;
}

/** Straight-line distance in km. */
export function distanceKm(a: LatLon, b: LatLon): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function nearestKvks(kvks: Kvk[], from: LatLon, count = 5): NearKvk[] {
  return kvks
    .filter((k) => k.lat !== undefined && k.lon !== undefined)
    .map((k) => ({ ...k, km: distanceKm(from, { lat: k.lat!, lon: k.lon! }) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count);
}

/** Searches by name and address, not by our position: ours may be kilometres off. */
export function directionsUrl(k: Kvk): string {
  const query = `Krishi Vigyan Kendra ${k.place} ${k.state}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
