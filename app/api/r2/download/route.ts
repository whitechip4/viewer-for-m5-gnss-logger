/**
 * API route: Generate signed URL for GPX file download
 * GET /api/r2/download?key=<file-key>
 */

import { NextRequest, NextResponse } from 'next/server';
import { isValidGpxKey, requireLogin } from '@/lib/api-guard';
import { getDownloadSignedUrl } from '@/lib/r2/utils';

export async function GET(request: NextRequest) {
  const denied = await requireLogin();
  if (denied) return denied;

  try {
    const searchParams = request.nextUrl.searchParams;
    const key = searchParams.get('key');

    if (!key) {
      return NextResponse.json(
        { error: 'Missing file key parameter' },
        { status: 400 }
      );
    }

    if (!isValidGpxKey(key)) {
      return NextResponse.json({ error: 'Invalid file key' }, { status: 400 });
    }

    const signedUrl = await getDownloadSignedUrl(key);

    return NextResponse.json({ url: signedUrl });
  } catch (error) {
    console.error('Error in /api/r2/download:', error);
    return NextResponse.json(
      { error: 'Failed to generate download URL' },
      { status: 500 }
    );
  }
}
