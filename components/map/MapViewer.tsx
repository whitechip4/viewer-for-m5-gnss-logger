/**
 * MapViewer component - Main Leaflet map component
 * This is a client component that renders the OpenStreetMap with GPX overlays
 */

'use client';

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState, useRef } from 'react';
import type { GPXData, Coordinate } from '@/types';
import styles from './MapViewer.module.scss';

// GPX由来のテキストをポップアップHTMLに埋め込む前にエスケープ
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Leaflet types
interface LeafletMap {
  map(element: HTMLElement, options: any): any;
  tileLayer(url: string, options: any): any;
  latLngBounds(latLngs: any[]): any;
  polyline(latLngs: any[], options: any): any;
  marker(latLng: any[], options: any): any;
  divIcon(options: any): any;
  Icon: {
    Default: {
      prototype: any;
      mergeOptions(options: any): void;
    };
  };
}

declare global {
  interface Window {
    L: LeafletMap;
  }
}

interface MapViewerProps {
  gpxData?: GPXData;
  center?: Coordinate;
  zoom?: number;
  className?: string;
}

export function MapViewer({
  gpxData,
  center = { lat: 35.6762, lng: 139.6503 }, // Default: Tokyo
  zoom = 13,
  className = '',
}: MapViewerProps) {
  console.log('[MapViewer] Component rendered, gpxData:', gpxData);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const [isLeafletLoaded, setIsLeafletLoaded] = useState(false);

  // Load Leaflet from CDN dynamically
  useEffect(() => {
    if (isLeafletLoaded) return;

    console.log('[MapViewer] Loading Leaflet from CDN...');

    // Check if Leaflet is already loaded
    if (typeof window !== 'undefined' && window.L) {
      console.log('[MapViewer] Leaflet already loaded');
      setIsLeafletLoaded(true);
      return;
    }

    let isLoaded = false;

    // Load Leaflet CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    link.onload = () => {
      console.log('[MapViewer] Leaflet CSS loaded');
    };
    document.head.appendChild(link);

    // Load Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => {
      console.log('[MapViewer] Leaflet JS loaded successfully from CDN');

      // Wait a bit to ensure CSS is also loaded
      setTimeout(() => {
        if (isLoaded) return;
        isLoaded = true;

        // Fix for default marker icons
        if (window.L && window.L.Icon && window.L.Icon.Default) {
          delete (window.L.Icon.Default.prototype as any)._getIconUrl;
          window.L.Icon.Default.mergeOptions({
            iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
            iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
          });
        }

        setIsLeafletLoaded(true);
      }, 100);
    };
    script.onerror = () => {
      console.error('[MapViewer] Failed to load Leaflet from CDN');
    };

    document.head.appendChild(script);
  }, [isLeafletLoaded]);

  // Initialize map (only once)
  useEffect(() => {
    console.log('[MapViewer] Map init useEffect - isLeafletLoaded:', isLeafletLoaded, 'mapRef.current:', mapRef.current);
    if (!isLeafletLoaded || !mapRef.current || mapInstanceRef.current || !window.L) return;

    const L = window.L;
    console.log('[MapViewer] Creating map instance with center:', [center.lat, center.lng], 'zoom:', zoom);

    // Create map instance
    const map = L.map(mapRef.current, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: true,
    });

    console.log('[MapViewer] Adding OpenStreetMap tile layer');
    // Add OpenStreetMap tile layer
    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    });

    tileLayer.on('loading', () => console.log('[MapViewer] Tiles loading...'));
    tileLayer.on('load', () => console.log('[MapViewer] Tiles loaded'));
    tileLayer.on('tileerror', (error: any) => console.error('[MapViewer] Tile error:', error));

    tileLayer.addTo(map);

    // Invalidate size to ensure map renders correctly
    setTimeout(() => {
      map.invalidateSize();
      console.log('[MapViewer] Map size invalidated');
    }, 100);

    mapInstanceRef.current = map;
    setIsMapReady(true);
    console.log('[MapViewer] Map initialized and ready');

    return () => {
      console.log('[MapViewer] Cleaning up map');
      map.remove();
      mapInstanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLeafletLoaded]); // Only depend on isLeafletLoaded, not center/zoom

  // Update map view when GPX data changes
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current || !gpxData || !window.L) return;

    const map = mapInstanceRef.current;
    const L = window.L;

    // Clear existing layers (except tile layers)
    map.eachLayer((layer: any) => {
      if (layer instanceof L.Polyline || layer instanceof L.Marker) {
        map.removeLayer(layer);
      }
    });

    // Draw tracks
    gpxData.tracks.forEach((track, trackIndex) => {
      track.segments.forEach((segment, segmentIndex) => {
        const latLngs: any[] = segment.points.map(
          (point) => [point.latitude, point.longitude]
        );

        if (latLngs.length > 0) {
          const polyline = L.polyline(latLngs, {
            color: '#3b82f6',
            weight: 3,
            opacity: 0.8,
          }).addTo(map);

          polyline.bindPopup(
            `<b>${escapeHtml(track.name || `Track ${trackIndex + 1}`)}</b><br>Segment ${
              segmentIndex + 1
            }<br>${segment.points.length} points`
          );
        }
      });
    });

    // Draw routes
    gpxData.routes.forEach((route, routeIndex) => {
      const latLngs: any[] = route.points.map(
        (point) => [point.latitude, point.longitude]
      );

      if (latLngs.length > 0) {
        const polyline = L.polyline(latLngs, {
          color: '#10b981',
          weight: 3,
          opacity: 0.8,
          dashArray: '10, 10',
        }).addTo(map);

        polyline.bindPopup(
          `<b>${escapeHtml(route.name || `Route ${routeIndex + 1}`)}</b><br>${
            route.points.length
          } points`
        );
      }
    });

    // Draw waypoints
    gpxData.waypoints.forEach((waypoint, waypointIndex) => {
      const marker = L.marker([waypoint.latitude, waypoint.longitude], {
        icon: L.divIcon({
          className: 'custom-marker',
          html: '<div class="custom-marker-pin"></div>',
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        }),
      }).addTo(map);

      const popupContent = [
        `<b>${escapeHtml(waypoint.name || `Waypoint ${waypointIndex + 1}`)}</b>`,
        waypoint.description && `<p>${escapeHtml(waypoint.description)}</p>`,
        waypoint.elevation && `<p>Elevation: ${waypoint.elevation.toFixed(0)}m</p>`,
      ]
        .filter(Boolean)
        .join('<br>');

      marker.bindPopup(popupContent);
    });

    // Fit bounds to show all GPX data
    const allLatLngs: any[] = [];

    gpxData.tracks.forEach((track) => {
      track.segments.forEach((segment) => {
        segment.points.forEach((point) => {
          allLatLngs.push([point.latitude, point.longitude]);
        });
      });
    });

    gpxData.routes.forEach((route) => {
      route.points.forEach((point) => {
        allLatLngs.push([point.latitude, point.longitude]);
      });
    });

    gpxData.waypoints.forEach((waypoint) => {
      allLatLngs.push([waypoint.latitude, waypoint.longitude]);
    });

    if (allLatLngs.length > 0) {
      const bounds = L.latLngBounds(allLatLngs);
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [isMapReady, gpxData]);

  console.log('[MapViewer] Rendering map div, isMapReady:', isMapReady, 'isLeafletLoaded:', isLeafletLoaded);
  return (
    <div
      ref={mapRef}
      className={`${styles.mapContainer} ${className}`.trim()}
    />
  );
}
