/**
 * GPXOverlay component - Renders GPX data overlay on map
 * This component handles the conversion of GPX data to map overlays
 */

'use client';

import type { GPXData } from '@/types';

interface GPXOverlayProps {
  gpxData: GPXData;
}

export function GPXOverlay(_props: GPXOverlayProps) {
  // This component is now integrated into MapViewer
  // Keeping it separate for future extensibility
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const props = _props;
  return null;
}
