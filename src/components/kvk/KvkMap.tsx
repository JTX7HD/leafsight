import { useEffect, useRef, useState } from 'react';
import type { LayerGroup, Map as LeafletMap } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './kvkMap.css';
import type { LatLon } from '../../utils/location';
import type { Kvk } from '../../services/kvk/kvkService';

/** Leaflet map with OpenStreetMap tiles. Loaded only on the KVK screen; the list beside it works without it. */
export default function KvkMap({ kvks, you, youLabel, offlineLabel, numbered }: {
  kvks: Kvk[]; you: LatLon | null; youLabel: string; offlineLabel: string; numbered: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const leaflet = useRef<typeof import('leaflet') | null>(null);
  const [ready, setReady] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    import('leaflet')
      .then((mod) => {
        if (gone || !box.current) return;
        const L = (mod as unknown as { default?: typeof mod }).default ?? mod;
        leaflet.current = L;
        // One-finger drags should scroll the page on phones, not get stuck in the map.
        const m = L.map(box.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile, center: [22.5, 80], zoom: 4 });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 17,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        })
          .on('tileerror', () => setTilesFailed(true))
          .on('tileload', () => setTilesFailed(false))
          .addTo(m);
        layer.current = L.layerGroup().addTo(m);
        map.current = m;
        setReady(true);
      })
      .catch(() => !gone && setTilesFailed(true));
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leaflet.current;
    const m = map.current;
    if (!ready || !L || !m || !layer.current) return;
    layer.current.clearLayers();
    const points: [number, number][] = [];
    const label = (text: string) => {
      const el = document.createElement('span');
      el.textContent = text;
      return el;
    };
    kvks.forEach((k, i) => {
      if (k.lat === undefined || k.lon === undefined) return;
      points.push([k.lat, k.lon]);
      L.marker([k.lat, k.lon], {
        title: `KVK ${k.place}`,
        icon: L.divIcon({ className: `kvk-pin${k.precision === 'exact' ? ' exact' : ''}`, html: numbered ? String(i + 1) : '', iconSize: numbered ? [28, 28] : [16, 16] }),
      }).bindPopup(label(`KVK ${k.place}, ${k.state}`)).addTo(layer.current!);
    });
    if (you) {
      points.push([you.lat, you.lon]);
      L.circleMarker([you.lat, you.lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#1d6fd1', fillOpacity: 1 })
        .bindPopup(label(youLabel)).addTo(layer.current);
    }
    if (points.length) m.fitBounds(points, { padding: [36, 36], maxZoom: 11 });
    else m.setView([22.5, 80], 4);
  }, [ready, kvks, you, youLabel, numbered]);

  return (
    <div className="relative isolate rounded-3xl overflow-hidden border border-line bg-subtle">
      <div ref={box} className="kvk-map h-[300px] sm:h-[420px] w-full" />
      {tilesFailed && (
        <p role="status" className="absolute inset-x-3 top-3 z-[1000] rounded-xl bg-surface text-ink-2 text-sm px-3 py-2 text-center border border-line">{offlineLabel}</p>
      )}
    </div>
  );
}
