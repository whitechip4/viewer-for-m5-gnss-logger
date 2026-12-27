/**
 * API route: List R2 items (folders and GPX files)
 * GET /api/r2/list?prefix=...
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireLogin } from '@/lib/api-guard';
import { listR2Items } from '@/lib/r2/utils';

export async function GET(request: NextRequest) {
  const denied = await requireLogin();
  if (denied) return denied;

  try {
    const searchParams = request.nextUrl.searchParams;
    const prefix = searchParams.get('prefix') || '';

    const { folders, files } = await listR2Items(prefix);

    return NextResponse.json({
      folders,
      files,
      currentPrefix: prefix,
    });
  } catch (error) {
    console.error('Error in /api/r2/list:', error);
    return NextResponse.json(
      { error: 'Failed to list R2 items' },
      { status: 500 }
    );
  }
}
