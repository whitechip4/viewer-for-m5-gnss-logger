/**
 * GPXFileList component - Display R2 folders and GPX files with navigation
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { File, Folder, ChevronRight, Home, ArrowLeft, MapPin, Clock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { formatFileSize } from '@/lib/r2/utils';
import { format } from 'date-fns';
import type { GPXFileMetadata, R2Folder, R2Item, BreadcrumbItem } from '@/types';
import styles from './GPXFileList.module.scss';

interface GPXFileListProps {
  onSelectFile: (file: GPXFileMetadata) => void;
  selectedFile?: GPXFileMetadata | null;
}

export function GPXFileList({ onSelectFile, selectedFile }: GPXFileListProps) {
  const [items, setItems] = useState<R2Item[]>([]);
  const [currentPrefix, setCurrentPrefix] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // パンくずナビゲーションを構築
  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    if (!currentPrefix) {
      return [{ label: 'Home', prefix: '' }];
    }

    // prefix='20240115/gpx/' の場合
    // -> 'Home' > '2024-01-15' というパンくずを構築
    const parts = currentPrefix.replace(/\/$/, '').split('/');
    const dateFolder = parts[0]; // '20240115'

    // YYYYMMDD 形式を読みやすい日付形式に変換
    let displayLabel = dateFolder;
    if (dateFolder.match(/^\d{8}$/)) {
      const year = dateFolder.substring(0, 4);
      const month = dateFolder.substring(4, 6);
      const day = dateFolder.substring(6, 8);
      displayLabel = `${year}-${month}-${day}`;
    }

    return [
      { label: 'Home', prefix: '' },
      { label: displayLabel, prefix: '' }, // ホームに戻る
    ];
  }, [currentPrefix]);

  // R2アイテムを取得
  useEffect(() => {
    async function fetchItems() {
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch(`/api/r2/list?prefix=${encodeURIComponent(currentPrefix)}`);
        if (!response.ok) {
          throw new Error('Failed to fetch R2 items');
        }
        const data = await response.json();

        // フォルダとファイルを統合してソート
        const allItems: R2Item[] = [
          ...(data.folders || []),
          ...(data.files || []),
        ];

        setItems(allItems);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    }

    fetchItems();
  }, [currentPrefix]);

  // 日付フォルダクリック時：自動的に /gpx/ を付加
  const handleFolderClick = (folder: R2Folder) => {
    // 日付フォルダの後に /gpx/ を付加してGPXファイルを取得
    setCurrentPrefix(folder.prefix + 'gpx/');
  };

  // パンくずクリック時
  const handleBreadcrumbClick = (breadcrumb: BreadcrumbItem) => {
    setCurrentPrefix(breadcrumb.prefix);
  };

  // 戻るボタンクリック時
  const handleBackClick = () => {
    if (currentPrefix) {
      setCurrentPrefix('');
    }
  };

  // ファイル選択時
  const handleFileClick = (file: GPXFileMetadata) => {
    console.log('[GPXFileList] File clicked:', file);
    onSelectFile(file);
  };

  if (isLoading) {
    return (
      <div className={styles.loadingContainer}>
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className={styles.errorCard}>
        <CardContent className="card-content">
          <p className={styles.errorText}>Error: {error}</p>
        </CardContent>
      </Card>
    );
  }

  if (items.length === 0) {
    return (
      <Card>
        <CardContent className={styles.emptyState}>
          <MapPin className="w-12 h-12 mx-auto mb-2 opacity-50 icon" />
          <p className={styles.emptyText}>
            {currentPrefix
              ? 'この場所にはGPXファイルがありません'
              : '日付フォルダが見つかりません'}
          </p>
        </CardContent>
      </Card>
    );
  }

  // アイテムかどうかを判定する関数
  const isR2Folder = (item: R2Item): item is R2Folder => {
    return (item as R2Folder).prefix !== undefined;
  };

  return (
    <div className={styles.container}>
      {/* パンくずナビゲーション */}
      <nav className={styles.breadcrumbs}>
        <button
          onClick={handleBackClick}
          disabled={!currentPrefix}
          className={`${styles.backButton} ${currentPrefix ? styles.enabled : styles.disabled}`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className={styles.breadcrumbList}>
          {breadcrumbs.map((crumb, index) => (
            <div key={index} className={styles.breadcrumbItem}>
              {index > 0 && (
                <span className={styles.separator}>/</span>
              )}
              <button
                onClick={() => handleBreadcrumbClick(crumb)}
                className={`${styles.breadcrumbItem} ${
                  index === breadcrumbs.length - 1 ? styles.current : styles.clickable
                }`}
              >
                {crumb.label === 'Home' && <Home className="w-4 h-4" />}
                <span>{crumb.label}</span>
              </button>
            </div>
          ))}
        </div>
      </nav>

      {/* アイテムリスト */}
      <div className={styles.itemList}>
        {items.map((item, index) => {
          if (isR2Folder(item)) {
            // フォルダアイテム
            return (
              <button
                key={`folder-${index}`}
                onClick={() => handleFolderClick(item)}
                className={styles.itemButton}
              >
                <div className={styles.itemContent}>
                  <Folder className={`w-5 h-5 ${styles.icon} ${styles.folder}`} />
                  <span className={`${styles.fileName} ${styles.itemInfo}`}>
                    {item.name}
                  </span>
                  <ChevronRight className={`w-5 h-5 ${styles.chevron}`} />
                </div>
              </button>
            );
          }

          // ファイルアイテム
          const isSelected = selectedFile?.key === item.key;
          return (
            <button
              key={`file-${index}`}
              onClick={() => handleFileClick(item)}
              className={`${styles.itemButton} ${isSelected ? styles.selected : ''}`}
            >
              <div className={styles.itemContent}>
                <File className={`w-5 h-5 ${styles.icon} ${styles.file}`} />
                <div className={styles.itemInfo}>
                  <p className={styles.fileName}>{item.name}</p>
                  <div className={styles.fileMeta}>
                    <span className={styles.metaItem}>
                      <Clock className="w-3 h-3" />
                      {format(new Date(item.lastModified), 'MMM d, yyyy HH:mm')}
                    </span>
                    <span>{formatFileSize(item.size)}</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
