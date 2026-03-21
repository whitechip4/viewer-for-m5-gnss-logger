/**
 * R2 utility functions
 */

import {
  ListObjectsV2Command,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2Client, getR2BucketName } from './client';
import type { GPXFileMetadata, R2Folder } from '@/types';

/**
 * R2バケット内のgnss-dataフォルダ以下の日付フォルダとGPXファイルを一覧表示
 * @param prefix - gnss-data/以降のフォルダプレフィックス
 * @returns フォルダとファイルを含むオブジェクト
 *
 * 構造: gnss-data/YYYYMMDD/gpx/～～～～.gpx
 * - prefix='': gnss-data/以下の日付フォルダ（YYYYMMDD）のみ返す
 * - prefix='20240115/gpx/': その日付のGPXファイルを返す
 */
const GNSS_DATA_PREFIX = 'gnss-data/';

/**
 * フォルダ名から日付をパースする
 * @param name - フォルダ名（例: "20240115"）
 * @returns Dateオブジェクト または null（日付でない場合）
 */
function parseFolderDate(name: string): Date | null {
  // YYYYMMDD形式（8桁の数字）にマッチするか確認
  const match = name.match(/^(\d{4})(\d{2})(\d{2})$/);

  if (!match) return null;

  const [, year, month, day] = match;

  // 有効な日付かチェック
  const date = new Date(`${year}-${month}-${day}`);
  if (isNaN(date.getTime())) return null;

  return date;
}

export async function listR2Items(prefix: string = ''): Promise<{
  folders: R2Folder[];
  files: GPXFileMetadata[];
}> {
  const client = getR2Client();
  const bucketName = getR2BucketName();

  const command = new ListObjectsV2Command({
    Bucket: bucketName,
    Prefix: GNSS_DATA_PREFIX + prefix,
    Delimiter: '/',  // フォルダ分離を有効化
    MaxKeys: 1000,
  });

  const response = await client.send(command);

  // トップレベル（prefix=''）の場合: 日付フォルダのみ返す
  const isRootLevel = prefix === '';

  // CommonPrefixesからフォルダを抽出
  const folders: R2Folder[] = (response.CommonPrefixes || [])
    .map((commonPrefix) => {
      const fullPrefix = commonPrefix.Prefix!;
      // gnss-data/ プレフィックスを取り除く
      const relativePrefix = fullPrefix.startsWith(GNSS_DATA_PREFIX)
        ? fullPrefix.slice(GNSS_DATA_PREFIX.length)
        : fullPrefix;

      const name = relativePrefix.replace(/\/$/, '').split('/').pop() || relativePrefix;
      const level = relativePrefix.split('/').filter(Boolean).length - 1;

      return { prefix: relativePrefix, name, level };
    })
    // トップレベルでは日付フォルダのみ表示（gpxフォルダは除外）
    .filter((folder) => {
      if (isRootLevel) {
        return folder.name !== 'gpx';
      }
      return true;
    })
    .sort((a, b) => {
      // YYYYMMDD形式の日付フォルダか判定
      const dateA = parseFolderDate(a.name);
      const dateB = parseFolderDate(b.name);

      // 両方とも日付フォルダの場合
      if (dateA && dateB) {
        return dateB.getTime() - dateA.getTime(); // 降順（新しい順）
      }

      // 片方のみ日付フォルダの場合、日付フォルダを優先
      if (dateA) return -1;
      if (dateB) return 1;

      // どちらも日付フォルダでない場合はアルファベット順
      return a.name.localeCompare(b.name);
    });

  // ContentsからGPXファイルを抽出
  const files: GPXFileMetadata[] = (response.Contents || [])
    .filter((object) => {
      const key = object.Key!;
      const isFolderMarker = key.endsWith('/');
      const isGPX = key.toLowerCase().endsWith('.gpx');

      return !isFolderMarker && isGPX;
    })
    .map((object) => {
      const fullKey = object.Key!;
      // gnss-data/ プレフィックスを取り除く
      const relativeKey = fullKey.startsWith(GNSS_DATA_PREFIX)
        ? fullKey.slice(GNSS_DATA_PREFIX.length)
        : fullKey;

      return {
        key: relativeKey,
        name: fullKey.split('/').pop() || fullKey,
        size: object.Size || 0,
        lastModified: object.LastModified || new Date(),
      };
    })
    .sort((a, b) => b.lastModified.getTime() - a.lastModified.getTime());

  return { folders, files };
}

/**
 * 全GPXファイルを一覧表示（レガシー関数）
 * @deprecated フォルダナビゲーションには listR2Items() を使用
 */
export async function listGPXFiles(): Promise<GPXFileMetadata[]> {
  const { files } = await listR2Items('');
  return files;
}

/**
 * Generate a signed URL for downloading a GPX file
 * @param key - 相対パス（gnss-data/以降）
 * @param expiresIn - URL expiration time in seconds (default: 1 hour)
 */
export async function getDownloadSignedUrl(
  key: string,
  expiresIn: number = 3600
): Promise<string> {
  const client = getR2Client();
  const bucketName = getR2BucketName();

  try {
    // gnss-data/ プレフィックスを追加
    const fullKey = key.startsWith(GNSS_DATA_PREFIX)
      ? key
      : GNSS_DATA_PREFIX + key;

    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: fullKey,
    });

    const signedUrl = await getSignedUrl(client, command, {
      expiresIn,
    });

    return signedUrl;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw new Error('Failed to generate download URL');
  }
}

/**
 * Fetch GPX file content as text
 * @param key - 相対パス（gnss-data/以降）
 */
export async function fetchGPXContent(key: string): Promise<string> {
  const client = getR2Client();
  const bucketName = getR2BucketName();

  try {
    // gnss-data/ プレフィックスを追加
    const fullKey = key.startsWith(GNSS_DATA_PREFIX)
      ? key
      : GNSS_DATA_PREFIX + key;

    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: fullKey,
    });

    const response = await client.send(command);

    if (!response.Body) {
      throw new Error('Empty response body');
    }

    // Convert stream to string
    const chunks: Uint8Array[] = [];
    const body = response.Body as { [Symbol.asyncIterator](): AsyncIterator<Uint8Array> };
    for await (const chunk of body) {
      chunks.push(chunk);
    }
    const content = Buffer.concat(chunks).toString('utf-8');

    return content;
  } catch (error) {
    console.error('Error fetching GPX content:', error);
    throw new Error('Failed to fetch GPX file content');
  }
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Format date for display
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
