'use client';

import React, { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

interface FleetDriverPin {
  id: string;
  name: string;
  status: 'free' | 'on_trip' | 'offline';
  vehicleLabel?: string;
}

export default function CabLiveMap({
  drivers,
  pickupAddress,
  dropAddress,
  pickupCoords,
  dropCoords,
}: {
  drivers: FleetDriverPin[];
  pickupAddress?: string;
  dropAddress?: string;
  pickupCoords?: { lat: number; lng: number } | null;
  dropCoords?: { lat: number; lng: number } | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const layerRef = useRef<any>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!containerRef.current) return;
      const L = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;

      const baseLat = pickupCoords?.lat ?? 13.0827;
      const baseLng = pickupCoords?.lng ?? 80.2707;

      if (!mapRef.current) {
        const map = L.map(containerRef.current, {
          center: [baseLat, baseLng],
          zoom: 12,
          zoomControl: true,
          attributionControl: false,
        });
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
        }).addTo(map);
        mapRef.current = map;
        layerRef.current = L.layerGroup().addTo(map);
      }

      const map = mapRef.current;
      const layer = layerRef.current;
      layer.clearLayers();
      const bounds: [number, number][] = [];

      // Plot fleet driver badges around city/pickup
      drivers.forEach((d, idx) => {
        const angle = (idx * 1.9) + 0.5;
        const offset = 0.012 + (idx % 3) * 0.008;
        const lat = baseLat + Math.sin(angle) * offset;
        const lng = baseLng + Math.cos(angle) * offset;
        const bg =
          d.status === 'on_trip' ? '#0A3161' : d.status === 'offline' ? '#64748b' : '#10b981';
        const label =
          d.status === 'on_trip' ? `${d.name} • On trip` : d.status === 'offline' ? `${d.name} • Offline` : `${d.name} • free`;

        const icon = L.divIcon({
          className: '',
          html: `<div style="display:inline-flex;align-items:center;gap:4px;background:${bg};color:#fff;padding:3px 9px;border-radius:9999px;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.25);border:2px solid #fff;">${label}</div>`,
          iconSize: [110, 24],
          iconAnchor: [55, 12],
        });
        L.marker([lat, lng], { icon })
          .bindTooltip(d.vehicleLabel || d.name, { direction: 'top' })
          .addTo(layer);
        bounds.push([lat, lng]);
      });

      if (pickupCoords) {
        const pIcon = L.divIcon({
          className: '',
          html: '<div style="background:#ff6325;color:#fff;padding:3px 9px;border-radius:9999px;font-size:10px;font-weight:900;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2px solid #fff;">Pickup</div>',
          iconSize: [64, 24],
          iconAnchor: [32, 12],
        });
        L.marker([pickupCoords.lat, pickupCoords.lng], { icon: pIcon })
          .bindTooltip(pickupAddress || 'Pickup', { direction: 'top' })
          .addTo(layer);
        bounds.push([pickupCoords.lat, pickupCoords.lng]);
      }

      if (dropCoords) {
        const dIcon = L.divIcon({
          className: '',
          html: '<div style="background:#0A3161;color:#fff;padding:3px 9px;border-radius:9999px;font-size:10px;font-weight:900;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2px solid #fff;">Drop</div>',
          iconSize: [54, 24],
          iconAnchor: [27, 12],
        });
        L.marker([dropCoords.lat, dropCoords.lng], { icon: dIcon })
          .bindTooltip(dropAddress || 'Drop', { direction: 'top' })
          .addTo(layer);
        bounds.push([dropCoords.lat, dropCoords.lng]);
      }

      if (pickupCoords && dropCoords) {
        L.polyline(
          [
            [pickupCoords.lat, pickupCoords.lng],
            [dropCoords.lat, dropCoords.lng],
          ],
          { color: '#ff6325', weight: 3, dashArray: '6 4' }
        ).addTo(layer);
      }

      if (bounds.length >= 2) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
      } else if (bounds.length === 1) {
        map.setView(bounds[0], 13);
      }
    })();

    return () => {
      active = false;
    };
  }, [drivers, pickupAddress, dropAddress, pickupCoords, dropCoords]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border-brand bg-bg-secondary">
      <div ref={containerRef} className="h-44 w-full z-0" />
    </div>
  );
}

