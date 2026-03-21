/**
 * GPX parser specific types
 */

/**
 * Parsed XML element representation
 */
export interface XMLElement {
  tagName: string;
  attributes: Record<string, string>;
  children: XMLElement[];
  textContent?: string;
}

/**
 * GPX parsing options
 */
export interface GPXParseOptions {
  /**
   * Whether to include waypoints in the result
   */
  includeWaypoints?: boolean;
  /**
   * Whether to include routes in the result
   */
  includeRoutes?: boolean;
  /**
   * Whether to include tracks in the result
   */
  includeTracks?: boolean;
}

/**
 * GPX parsing result with metadata
 */
export interface GPXParseResult {
  success: boolean;
  data?: import('@/types').GPXData;
  error?: string;
}
