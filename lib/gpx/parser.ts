/**
 * GPX XML Parser
 * Parses GPX 1.1 format files using browser's DOMParser
 */

import type {
  GPXData,
  GPSTrack,
  GPSTrackSegment,
  GPSTrackPoint,
  GPSWaypoint,
  GPSRoute,
  GPXStatistics,
} from '@/types';

/**
 * Parse GPX XML string into structured data
 */
export function parseGPX(xmlString: string): GPXData {
  // For server-side parsing, use xmljs or similar
  // For now, we'll use a simple regex-based approach for server-side
  // Client-side will use DOMParser

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml');

  // Check for parsing errors
  const parseError = xmlDoc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid GPX XML: ' + parseError.textContent);
  }

  const gpxElement = xmlDoc.documentElement;

  // Parse metadata
  const metadata = parseMetadata(gpxElement);

  // Parse waypoints
  const waypoints = parseWaypoints(gpxElement);

  // Parse routes
  const routes = parseRoutes(gpxElement);

  // Parse tracks
  const tracks = parseTracks(gpxElement);

  return {
    metadata,
    waypoints,
    routes,
    tracks,
  };
}

/**
 * Parse GPX metadata section
 */
function parseMetadata(gpxElement: Element): GPXData['metadata'] {
  const metadata = gpxElement.querySelector('metadata') || gpxElement;

  return {
    name: getTextContent(metadata, 'name'),
    description: getTextContent(metadata, 'desc'),
    author: getTextContent(metadata, 'author'),
    time: parseDateTime(getTextContent(metadata, 'time')),
  };
}

/**
 * Parse all waypoints (wpt elements)
 */
function parseWaypoints(gpxElement: Element): GPSWaypoint[] {
  const waypoints: GPSWaypoint[] = [];
  const wptElements = gpxElement.querySelectorAll('wpt');

  wptElements.forEach((wpt) => {
    const lat = parseFloat(wpt.getAttribute('lat') || '0');
    const lon = parseFloat(wpt.getAttribute('lon') || '0');

    if (isNaN(lat) || isNaN(lon)) return;

    waypoints.push({
      name: getTextContent(wpt, 'name'),
      latitude: lat,
      longitude: lon,
      elevation: parseNumber(getTextContent(wpt, 'ele')),
      timestamp: parseDateTime(getTextContent(wpt, 'time')),
      description: getTextContent(wpt, 'desc'),
    });
  });

  return waypoints;
}

/**
 * Parse all routes (rte elements)
 */
function parseRoutes(gpxElement: Element): GPSRoute[] {
  const routes: GPSRoute[] = [];
  const rteElements = gpxElement.querySelectorAll('rte');

  rteElements.forEach((rte) => {
    const route: GPSRoute = {
      name: getTextContent(rte, 'name'),
      points: [],
    };

    const rteptElements = rte.querySelectorAll('rtept');
    rteptElements.forEach((rtept) => {
      const lat = parseFloat(rtept.getAttribute('lat') || '0');
      const lon = parseFloat(rtept.getAttribute('lon') || '0');

      if (!isNaN(lat) && !isNaN(lon)) {
        route.points.push({
          latitude: lat,
          longitude: lon,
          elevation: parseNumber(getTextContent(rtept, 'ele')),
          timestamp: parseDateTime(getTextContent(rtept, 'time')),
        });
      }
    });

    if (route.points.length > 0) {
      routes.push(route);
    }
  });

  return routes;
}

/**
 * Parse all tracks (trk elements)
 */
function parseTracks(gpxElement: Element): GPSTrack[] {
  const tracks: GPSTrack[] = [];
  const trkElements = gpxElement.querySelectorAll('trk');

  trkElements.forEach((trk) => {
    const track: GPSTrack = {
      name: getTextContent(trk, 'name'),
      segments: [],
    };

    const trksegElements = trk.querySelectorAll('trkseg');
    trksegElements.forEach((trkseg) => {
      const segment: GPSTrackSegment = {
        points: [],
      };

      const trkptElements = trkseg.querySelectorAll('trkpt');
      trkptElements.forEach((trkpt) => {
        const lat = parseFloat(trkpt.getAttribute('lat') || '0');
        const lon = parseFloat(trkpt.getAttribute('lon') || '0');

        if (!isNaN(lat) && !isNaN(lon)) {
          segment.points.push({
            latitude: lat,
            longitude: lon,
            elevation: parseNumber(getTextContent(trkpt, 'ele')),
            timestamp: parseDateTime(getTextContent(trkpt, 'time')),
            speed: parseNumber(getTextContent(trkpt, 'speed')),
            course: parseNumber(getTextContent(trkpt, 'course')),
          });
        }
      });

      if (segment.points.length > 0) {
        track.segments.push(segment);
      }
    });

    if (track.segments.length > 0) {
      tracks.push(track);
    }
  });

  return tracks;
}

/**
 * Get text content from child element
 */
function getTextContent(parent: Element, tagName: string): string | undefined {
  const element = parent.querySelector(tagName);
  return element?.textContent?.trim() || undefined;
}

/**
 * Parse number from string
 */
function parseNumber(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const num = parseFloat(value);
  return isNaN(num) ? undefined : num;
}

/**
 * Parse ISO 8601 datetime string
 */
function parseDateTime(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return isNaN(date.getTime()) ? undefined : date;
}

/**
 * Calculate statistics from GPX data
 */
export function calculateGPXStatistics(gpxData: GPXData): GPXStatistics {
  const stats: GPXStatistics = {
    pointCount: 0,
  };

  // Collect all track points
  const allPoints: GPSTrackPoint[] = [];

  for (const track of gpxData.tracks) {
    for (const segment of track.segments) {
      allPoints.push(...segment.points);
    }
  }

  // Also include route points if no tracks
  if (allPoints.length === 0) {
    for (const route of gpxData.routes) {
      allPoints.push(...route.points);
    }
  }

  if (allPoints.length === 0) {
    return stats;
  }

  stats.pointCount = allPoints.length;
  stats.startPoint = allPoints[0];
  stats.endPoint = allPoints[allPoints.length - 1];

  // Calculate elevation stats
  const elevations = allPoints
    .map((p) => p.elevation)
    .filter((e): e is number => e !== undefined);

  if (elevations.length > 0) {
    stats.maxElevation = Math.max(...elevations);
    stats.minElevation = Math.min(...elevations);

    // Calculate elevation gain/loss
    let gain = 0;
    let loss = 0;
    let prevElevation = elevations[0];

    for (let i = 1; i < elevations.length; i++) {
      const diff = elevations[i] - prevElevation;
      if (diff > 0) {
        gain += diff;
      } else {
        loss += Math.abs(diff);
      }
      prevElevation = elevations[i];
    }

    stats.elevationGain = gain;
    stats.elevationLoss = loss;
  }

  // Calculate distance
  let totalDistance = 0;
  for (let i = 1; i < allPoints.length; i++) {
    totalDistance += haversineDistance(
      allPoints[i - 1].latitude,
      allPoints[i - 1].longitude,
      allPoints[i].latitude,
      allPoints[i].longitude
    );
  }
  stats.distance = totalDistance;

  // Calculate duration
  const timestamps = allPoints
    .map((p) => p.timestamp)
    .filter((t): t is Date => t !== undefined);

  if (timestamps.length >= 2) {
    const startTime = timestamps[0].getTime();
    const endTime = timestamps[timestamps.length - 1].getTime();
    stats.duration = (endTime - startTime) / 1000;

    // Calculate average speed
    if (stats.distance && stats.duration > 0) {
      stats.avgSpeed = (stats.distance / stats.duration) * 3600; // km/h
    }
  }

  // Calculate max speed from track point data
  const speeds = allPoints
    .map((p) => p.speed)
    .filter((s): s is number => s !== undefined);

  if (speeds.length > 0) {
    stats.maxSpeed = Math.max(...speeds) * 3.6; // Convert m/s to km/h
  }

  return stats;
}

/**
 * Calculate distance between two points using Haversine formula
 * Returns distance in kilometers
 */
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Convert GPX data to GeoJSON FeatureCollection
 */
export function gpxToGeoJSON(gpxData: GPXData): GeoJSON.FeatureCollection {
  const features: GeoJSON.Feature[] = [];

  // Add tracks as LineString features
  gpxData.tracks.forEach((track, trackIndex) => {
    track.segments.forEach((segment, segmentIndex) => {
      const coordinates: GeoJSON.Position[] = segment.points.map((point) =>
        [point.longitude, point.latitude, point.elevation].filter(
          (v): v is number => v !== undefined
        )
      );

      features.push({
        type: 'Feature',
        properties: {
          type: 'track',
          name: track.name || `Track ${trackIndex + 1}`,
          segmentIndex,
        },
        geometry: {
          type: 'LineString',
          coordinates,
        },
      });
    });
  });

  // Add routes as LineString features
  gpxData.routes.forEach((route, routeIndex) => {
    const coordinates: GeoJSON.Position[] = route.points.map((point) =>
      [point.longitude, point.latitude, point.elevation].filter(
        (v): v is number => v !== undefined
      )
    );

    features.push({
      type: 'Feature',
      properties: {
        type: 'route',
        name: route.name || `Route ${routeIndex + 1}`,
      },
      geometry: {
        type: 'LineString',
        coordinates,
      },
    });
  });

  // Add waypoints as Point features
  gpxData.waypoints.forEach((waypoint, waypointIndex) => {
    features.push({
      type: 'Feature',
      properties: {
        type: 'waypoint',
        name: waypoint.name || `Waypoint ${waypointIndex + 1}`,
        description: waypoint.description,
      },
      geometry: {
        type: 'Point',
        coordinates: [waypoint.longitude, waypoint.latitude, waypoint.elevation].filter(
          (v): v is number => v !== undefined
        ) as GeoJSON.Position,
      },
    });
  });

  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * Calculate map bounds from GPX data
 */
export function calculateBounds(gpxData: GPXData): {
  north: number;
  south: number;
  east: number;
  west: number;
} {
  const allPoints: { latitude: number; longitude: number }[] = [];

  // Collect all points
  gpxData.tracks.forEach((track) => {
    track.segments.forEach((segment) => {
      allPoints.push(...segment.points);
    });
  });

  gpxData.routes.forEach((route) => {
    allPoints.push(...route.points);
  });

  gpxData.waypoints.forEach((waypoint) => {
    allPoints.push(waypoint);
  });

  if (allPoints.length === 0) {
    return { north: 0, south: 0, east: 0, west: 0 };
  }

  let minLat = allPoints[0].latitude;
  let maxLat = allPoints[0].latitude;
  let minLon = allPoints[0].longitude;
  let maxLon = allPoints[0].longitude;

  for (const point of allPoints) {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLon = Math.min(minLon, point.longitude);
    maxLon = Math.max(maxLon, point.longitude);
  }

  return {
    north: maxLat,
    south: minLat,
    east: maxLon,
    west: minLon,
  };
}
