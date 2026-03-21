/**
 * GPS and GPX related type definitions
 */

/**
 * Represents a single GPS track point
 */
export interface GPSTrackPoint {
  latitude: number;
  longitude: number;
  elevation?: number;
  timestamp?: Date;
  speed?: number; // m/s
  course?: number; // degrees
}

/**
 * Represents a track segment (continuous series of track points)
 */
export interface GPSTrackSegment {
  points: GPSTrackPoint[];
}

/**
 * Represents a complete GPS track
 */
export interface GPSTrack {
  name?: string;
  segments: GPSTrackSegment[];
}

/**
 * Represents a waypoint (named point of interest)
 */
export interface GPSWaypoint {
  name?: string;
  latitude: number;
  longitude: number;
  elevation?: number;
  timestamp?: Date;
  description?: string;
}

/**
 * Represents a route (planned course with waypoints)
 */
export interface GPSRoute {
  name?: string;
  points: GPSTrackPoint[];
}

/**
 * Complete GPX file structure
 */
export interface GPXData {
  metadata?: {
    name?: string;
    description?: string;
    author?: string;
    time?: Date;
  };
  waypoints: GPSWaypoint[];
  routes: GPSRoute[];
  tracks: GPSTrack[];
}

/**
 * GPX file metadata from R2（gnss-data/以降の相対パス）
 */
export interface GPXFileMetadata {
  key: string;           // 相対キーパス (例: "20240115/gpx/track.gpx")
  name: string;          // ファイル名 (例: "track.gpx")
  size: number;
  lastModified: Date;
  url?: string; // Signed URL for download
}

/**
 * GPX statistics calculated from track data
 */
export interface GPXStatistics {
  startPoint?: GPSTrackPoint;
  endPoint?: GPSTrackPoint;
  distance?: number; // in kilometers
  duration?: number; // in seconds
  maxElevation?: number; // in meters
  minElevation?: number; // in meters
  elevationGain?: number; // in meters
  elevationLoss?: number; // in meters
  maxSpeed?: number; // in km/h
  avgSpeed?: number; // in km/h
  pointCount: number;
}

/**
 * Coordinate pair for mapping
 */
export interface Coordinate {
  lat: number;
  lng: number;
}

/**
 * Map bounds (bounding box)
 */
export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/**
 * R2内のフォルダを表す（gnss-data/以降の相対パス）
 */
export interface R2Folder {
  prefix: string;        // 相対プレフィックスパス (例: "20240115/" または "20240115/gpx/")
  name: string;          // 表示名 (例: "20240115" または "gpx")
  level: number;         // 階層レベル
}

/**
 * フォルダとファイルの統合型
 */
export type R2Item = R2Folder | GPXFileMetadata;

/**
 * フォルダかどうかを判定するタイプガード
 */
export function isFolder(item: R2Item): item is R2Folder {
  return (item as R2Folder).prefix !== undefined;
}

/**
 * パンくずナビゲーションアイテム
 */
export interface BreadcrumbItem {
  label: string;
  prefix: string;        // ルートの場合は空文字列
}
