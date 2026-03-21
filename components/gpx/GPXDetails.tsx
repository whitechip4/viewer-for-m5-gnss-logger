/**
 * GPXDetails component - Display selected GPX file details and statistics
 */

'use client';

import { useState, useEffect } from 'react';
import { Download, MapPin, Clock, Mountain, Activity, Ruler } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatFileSize } from '@/lib/r2/utils';
import { format } from 'date-fns';
import type { GPXFileMetadata, GPXStatistics } from '@/types';
import { parseGPX, calculateGPXStatistics } from '@/lib/gpx/parser';
import styles from './GPXDetails.module.scss';

interface GPXDetailsProps {
  file: GPXFileMetadata | null;
}

export function GPXDetails({ file }: GPXDetailsProps) {
  const [statistics, setStatistics] = useState<GPXStatistics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchGPXContent() {
      if (!file) {
        setStatistics(null);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(`/api/r2/content?key=${encodeURIComponent(file.key)}`);
        if (!response.ok) {
          throw new Error('Failed to fetch GPX content');
        }

        const content = await response.text();

        // Parse GPX and calculate statistics
        const gpxData = parseGPX(content);
        const stats = calculateGPXStatistics(gpxData);
        setStatistics(stats);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        setStatistics(null);
      } finally {
        setIsLoading(false);
      }
    }

    fetchGPXContent();
  }, [file]);

  const handleDownload = async () => {
    if (!file) return;

    try {
      const response = await fetch(`/api/r2/download?key=${encodeURIComponent(file.key)}`);
      if (!response.ok) {
        throw new Error('Failed to generate download URL');
      }

      const data = await response.json();
      // Open in new tab - only works on client side
      if (typeof window !== 'undefined') {
        window.open(data.url, '_blank');
      }
    } catch (err) {
      console.error('Download error:', err);
    }
  };

  if (!file) {
    return (
      <Card>
        <CardContent className={styles.emptyState}>
          <MapPin className={`${styles.icon} w-12 h-12 mx-auto mb-2`} />
          <p className={styles.text}>Select a GPX file to view details</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className={styles.loadingState}>
          <div className="flex items-center justify-center">
            <LoadingSpinner size="lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={styles.errorCard}>
        <CardContent className={styles.loadingState}>
          <p className={styles.errorText}>Error: {error}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{file.name}</CardTitle>
      </CardHeader>
      <CardContent className={styles.container}>
        {/* File Info */}
        <div className={styles.detailsSection}>
          <div className={styles.detailRow}>
            <span className={styles.label}>Size</span>
            <span className={styles.value}>{formatFileSize(file.size)}</span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.label}>Modified</span>
            <span className={styles.value}>
              {format(new Date(file.lastModified), 'MMM d, yyyy HH:mm')}
            </span>
          </div>
        </div>

        {/* Statistics */}
        {statistics && statistics.pointCount > 0 && (
          <>
            <hr className={styles.divider} />
            <div className={styles.statisticsSection}>
              <h3 className={styles.statisticsTitle}>Statistics</h3>

              <div className={styles.statisticsGrid}>
                {statistics.distance !== undefined && (
                  <div className={styles.statItem}>
                    <Ruler className={`w-4 h-4 ${styles.icon} ${styles.iconBlue}`} />
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Distance</p>
                      <p className={styles.statValue}>{statistics.distance.toFixed(2)} km</p>
                    </div>
                  </div>
                )}

                {statistics.duration !== undefined && (
                  <div className={styles.statItem}>
                    <Clock className={`w-4 h-4 ${styles.icon} ${styles.iconGreen}`} />
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Duration</p>
                      <p className={styles.statValue}>{formatDuration(statistics.duration)}</p>
                    </div>
                  </div>
                )}

                {statistics.maxElevation !== undefined && (
                  <div className={styles.statItem}>
                    <Mountain className={`w-4 h-4 ${styles.icon} ${styles.iconPurple}`} />
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Max Elevation</p>
                      <p className={styles.statValue}>{statistics.maxElevation.toFixed(0)} m</p>
                    </div>
                  </div>
                )}

                {statistics.avgSpeed !== undefined && (
                  <div className={styles.statItem}>
                    <Activity className={`w-4 h-4 ${styles.icon} ${styles.iconOrange}`} />
                    <div className={styles.statContent}>
                      <p className={styles.statLabel}>Avg Speed</p>
                      <p className={styles.statValue}>{statistics.avgSpeed.toFixed(1)} km/h</p>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.statCount}>
                {statistics.pointCount} track points
              </div>
            </div>
          </>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleDownload} className={styles.downloadButton} variant="primary">
          <Download className="w-4 h-4 mr-2" />
          Download GPX
        </Button>
      </CardFooter>
    </Card>
  );
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
}
