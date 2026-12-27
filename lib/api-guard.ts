/**
 * APIルート共通の保護処理
 *
 * middleware.ts だけに頼ると、フレームワーク側にmiddlewareを迂回する
 * 脆弱性があった場合にデータが露出するため、各APIでもログインを確認する。
 */

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

/**
 * ログイン済みかを確認する
 * @returns 未ログインなら401レスポンス、ログイン済みなら null
 */
export async function requireLogin(): Promise<NextResponse | null> {
  // 認証設定の異常時に session がエラー情報だけを持つ場合があるため、
  // session の有無ではなくユーザーIDの有無で判定する
  const session = await auth();
  if (session?.user?.id) {
    return null;
  }
  return NextResponse.json(
    { error: 'Unauthorized' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}

/**
 * 取得を許可するGPXファイルのキーかを確認する
 * （gnss-data/ 配下の .gpx のみ。親ディレクトリ参照や制御文字は拒否）
 */
export function isValidGpxKey(key: string): boolean {
  return (
    key.length <= 1024 &&
    key.toLowerCase().endsWith('.gpx') &&
    !/[\u0000-\u001f\u007f\\]/.test(key) &&
    !key.split('/').some((part) => part === '..' || part === '.')
  );
}
