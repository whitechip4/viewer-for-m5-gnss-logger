/**
 * MapControls component - Zoom and view controls
 */

'use client';

import { Map, ZoomIn, ZoomOut, Maximize2, Locate } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import styles from './MapControls.module.scss';

interface MapControlsProps {
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onFitBounds?: () => void;
  onFullscreen?: () => void;
  onCenter?: () => void;
  className?: string;
}

export function MapControls({
  onZoomIn,
  onZoomOut,
  onFitBounds,
  onFullscreen,
  onCenter,
  className = '',
}: MapControlsProps) {
  return (
    <div className={`${styles.controls} ${className}`.trim()}>
      {onZoomIn && (
        <Button
          variant="primary"
          size="sm"
          onClick={onZoomIn}
          className={styles.button}
          aria-label="Zoom in"
        >
          <ZoomIn className="w-4 h-4" />
        </Button>
      )}
      {onZoomOut && (
        <Button
          variant="primary"
          size="sm"
          onClick={onZoomOut}
          className={styles.button}
          aria-label="Zoom out"
        >
          <ZoomOut className="w-4 h-4" />
        </Button>
      )}
      {onFitBounds && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onFitBounds}
          className={styles.button}
          aria-label="Fit bounds"
        >
          <Map className="w-4 h-4" />
        </Button>
      )}
      {onCenter && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onCenter}
          className={styles.button}
          aria-label="Center map"
        >
          <Locate className="w-4 h-4" />
        </Button>
      )}
      {onFullscreen && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onFullscreen}
          className={styles.button}
          aria-label="Fullscreen"
        >
          <Maximize2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}
