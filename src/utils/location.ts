/**
 * The farmer's rough position, shared by the weather card and the KVK finder.
 * Asked for only on a tap, rounded to about 1 km, and saved on this device only.
 */
const LOC_KEY = 'agrivision_weather_location';

export interface LatLon { lat: number; lon: number }
export type LocationError = 'denied' | 'failed' | 'unsupported';

export function savedLocation(): LatLon | null {
  try {
    const v = JSON.parse(localStorage.getItem(LOC_KEY) ?? 'null') as LatLon | null;
    return v && Number.isFinite(v.lat) && Number.isFinite(v.lon) ? { lat: v.lat, lon: v.lon } : null;
  } catch {
    return null;
  }
}

export function askLocation(): Promise<LatLon> {
  return new Promise((resolve, reject: (e: LocationError) => void) => {
    if (!('geolocation' in navigator)) return reject('unsupported');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: Math.round(pos.coords.latitude * 100) / 100, lon: Math.round(pos.coords.longitude * 100) / 100 };
        try {
          localStorage.setItem(LOC_KEY, JSON.stringify(loc));
        } catch {
          // private mode: works for this visit only
        }
        resolve(loc);
      },
      (err) => reject(err.code === err.PERMISSION_DENIED ? 'denied' : 'failed'),
      { maximumAge: 60 * 60 * 1000, timeout: 15000 },
    );
  });
}
