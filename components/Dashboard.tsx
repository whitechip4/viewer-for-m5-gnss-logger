/**
 * Dashboard component - Main client component for GPS Log Viewer
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { GPXFileList } from '@/components/gpx/GPXFileList';
import { GPXDetails } from '@/components/gpx/GPXDetails';
import type { GPXData, GPXFileMetadata } from '@/types';
import { parseGPX } from '@/lib/gpx/parser';
import styles from './Dashboard.module.scss';

// MapViewerを動的にインポートしてSSRを回避
const MapViewer = dynamic(
  () => {
    console.log('[Dashboard] Loading MapViewer dynamically...');
    return import('@/components/map/MapViewer').then(mod => {
      console.log('[Dashboard] MapViewer module loaded:', mod);
      console.log('[Dashboard] MapViewer export:', mod.MapViewer);
      return mod.MapViewer;
    }).catch((error) => {
      console.error('[Dashboard] Failed to load MapViewer:', error);
      throw error;
    });
  },
  {
    ssr: false,
    loading: () => {
      console.log('[Dashboard] MapViewer loading state');
      return (
        <div className={`${styles.loadingState}`}>
          <div className={`${styles.spinner} ${styles.md}`}></div>
        </div>
      );
    }
  }
);

export function Dashboard() {
  console.log('[Dashboard] Component rendered');
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileParam = searchParams?.get('file');
  const [selectedFile, setSelectedFile] = useState<GPXFileMetadata | null>(null);
  const [gpxData, setGpxData] = useState<GPXData | undefined>(undefined);
  const [isLoadingGPX, setIsLoadingGPX] = useState(false);

  // Load GPX file from URL param on mount
  useEffect(() => {
    if (fileParam && !selectedFile) {
      // Auto-load file from URL
      handleSelectFileByKey(fileParam);
    }
    // We only want to run when fileParam changes, not when selectedFile changes
    // to avoid infinite loops. handleSelectFileByKey is stable as it's defined at module level.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileParam]);

  const handleSelectFile = async (file: GPXFileMetadata) => {
    console.log('[Dashboard] handleSelectFile called with:', file);
    setSelectedFile(file);
    setIsLoadingGPX(true);

    try {
      // Update URL with file parameter (use replace to avoid full page reload)
      const params = new URLSearchParams();
      params.set('file', file.key);
      router.replace(`/?${params.toString()}`);

      // Fetch and parse GPX content
      const response = await fetch(`/api/r2/content?key=${encodeURIComponent(file.key)}`);
      if (!response.ok) {
        throw new Error('Failed to fetch GPX content');
      }

      const content = await response.text();
      console.log('[Dashboard] GPX content length:', content.length);
      console.log('[Dashboard] GPX content preview:', content.substring(0, 200));
      const parsed = parseGPX(content);
      console.log('[Dashboard] Parsed GPX data:', parsed);
      console.log('[Dashboard] Tracks:', parsed.tracks.length);
      console.log('[Dashboard] Routes:', parsed.routes.length);
      console.log('[Dashboard] Waypoints:', parsed.waypoints.length);
      setGpxData(parsed);
    } catch (error) {
      console.error('Error loading GPX:', error);
      setGpxData(undefined);
    } finally {
      setIsLoadingGPX(false);
    }
  };

  const handleSelectFileByKey = async (key: string) => {
    const file: GPXFileMetadata = {
      key,
      name: key.split('/').pop() || key,
      size: 0,
      lastModified: new Date(),
    };
    await handleSelectFile(file);
  };

  return (
    <div className={styles.dashboard}>
      <Header />

      <main className={styles.main}>
        <div className={styles.grid}>
          {/* Sidebar - GPX File List */}
          <div className={`${styles.panel} ${styles.sidebar} lg-col-span-3 xl-col-span-2`}>
            <div className={styles.panelHeader}>
              <h2>GPX Files</h2>
            </div>
            <div className={styles.panelContent}>
              <GPXFileList
                onSelectFile={handleSelectFile}
                selectedFile={selectedFile}
              />
            </div>
          </div>

          {/* Main Map Area */}
          <div className={`${styles.panel} ${styles.map} ${styles.mapArea} lg-col-span-6 xl-col-span-7`}>
            <div className={styles.panelHeader}>
              <h2>Map View</h2>
            </div>
            <div className={styles.mapWrapper}>
              {isLoadingGPX ? (
                <div className={styles.loadingState}>
                  <div className={`${styles.spinner} ${styles.md}`}></div>
                </div>
              ) : (
                <>
                  {console.log('[Dashboard] Rendering MapViewer with gpxData:', gpxData)}
                  <MapViewer gpxData={gpxData} />
                </>
              )}
            </div>
          </div>

          {/* Details Panel */}
          <div className={`${styles.panel} ${styles.details} lg-col-span-3 xl-col-span-3`}>
            <div className={styles.panelHeader}>
              <h2>Details</h2>
            </div>
            <div className={styles.panelContent}>
              <GPXDetails file={selectedFile} />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
