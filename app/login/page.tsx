/**
 * Login page
 */

'use client';

import { useState } from 'react';
import { signIn, useSession } from 'next-auth/react';
import { Map, Lock, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card';
import styles from './login.module.scss';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { status } = useSession();

  // すでに認証されている場合はホームにリダイレクト
  if (status === 'authenticated') {
    router.push('/');
    return null;
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      console.log('[LOGIN] Attempting sign in with username:', username);

      const result = await signIn('credentials', {
        username,
        password,
        redirect: false,
        callbackUrl: '/',
      });

      console.log('[LOGIN] Result:', result);

      if (!result) {
        console.error('[LOGIN] Result is undefined');
        setError('ログイン処理でエラーが発生しました。result が undefined です。');
        setIsLoading(false);
        return;
      }

      if (result.error) {
        console.error('[LOGIN] Error:', result.error);
        setError(
          result.error === 'RATE_LIMITED'
            ? 'ログイン試行回数が上限に達しました。'
            : result.error === 'CredentialsSignin'
            ? 'ユーザー名またはパスワードが間違っています'
            : `ログインエラー: ${result.error}`
        );
        setIsLoading(false);
        return;
      }

      if (!result.ok) {
        console.error('[LOGIN] Authentication failed (ok=false)');
        setError('ユーザー名またはパスワードが間違っています（ok=false）');
        setIsLoading(false);
        return;
      }

      // 認証成功 - ホームに遷移
      console.log('[LOGIN] Authentication successful, redirecting to home...');
      router.push('/');
      router.refresh();
    } catch (err) {
      console.error('[LOGIN] Exception:', err);
      setError('ログイン中にエラーが発生しました');
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.headerSection}>
          <div className={styles.logoContainer}>
            <Map className="w-8 h-8" />
          </div>
          <h1 className={styles.title}>
            GPS Log Viewer
          </h1>
          <p className={styles.subtitle}>
            GPSログにアクセスするにはログインしてください
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="w-5 h-5" />
              ログイン
            </CardTitle>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className={styles.form}>
              {error && (
                <div className={styles.errorAlert}>
                  {error}
                </div>
              )}

              <div className={styles.formGroup}>
                <label
                  htmlFor="username"
                  className={styles.label}
                >
                  ユーザー名
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className={styles.input}
                  placeholder="ユーザー名を入力"
                />
              </div>

              <div className={styles.formGroup}>
                <label
                  htmlFor="password"
                  className={styles.label}
                >
                  パスワード
                </label>
                <div className={styles.passwordWrapper}>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className={`${styles.input} ${styles.passwordInput}`}
                    placeholder="パスワードを入力"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={styles.passwordToggle}
                    aria-label={showPassword ? 'パスワードを非表示' : 'パスワードを表示'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5" />
                    ) : (
                      <Eye className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                type="submit"
                disabled={isLoading}
                className={styles.submitButton}
                variant="primary"
              >
                {isLoading ? 'ログイン中...' : 'ログイン'}
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
