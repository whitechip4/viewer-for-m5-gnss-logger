/**
 * API route: Fetch GPX file content
 * GET /api/r2/content?key=<file-key>
 */

import { NextRequest, NextResponse } from 'next/server';
import { isValidGpxKey, requireLogin } from '@/lib/api-guard';
import { fetchGPXContent } from '@/lib/r2/utils';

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

    const content = await fetchGPXContent(key);

    return new NextResponse(content, {
      headers: {
        'Content-Type': 'application/gpx+xml',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error in /api/r2/content:', error);
    return NextResponse.json(
      { error: 'Failed to fetch GPX content' },
      { status: 500 }
    );
  }
}
