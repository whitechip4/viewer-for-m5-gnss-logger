# Cloud GPS Log Viewer

Cloudflare R2クラウドストレージに保存されているGPSログデータ（.gpx）の一覧を取得し、選択したものをOpenStreetMapで可視化するNext.jsアプリケーションです。
[M5GnssLogger](https://github.com/whitechip4/M5-GNSS-LOGGER)のデータを可視化する目的で作っています。

![Main Image](readme_img/main_image.png)

## 目次

- [Cloud GPS Log Viewer](#cloud-gps-log-viewer)
  - [目次](#目次)
  - [機能概要](#機能概要)
  - [技術スタック](#技術スタック)
  - [開発環境のセットアップ](#開発環境のセットアップ)
    - [1. リポジトリのクローン](#1-リポジトリのクローン)
    - [2. 依存関係のインストール](#2-依存関係のインストール)
    - [3. 環境変数の設定](#3-環境変数の設定)
    - [4. 開発サーバーの起動](#4-開発サーバーの起動)
  - [本番デプロイ手順 (Vercel)](#本番デプロイ手順-vercel)
    - [事前準備](#事前準備)
    - [Vercel プロジェクトの作成](#vercel-プロジェクトの作成)
    - [R2バケットの作成とGPXファイルのアップロード](#r2バケットの作成とgpxファイルのアップロード)
    - [R2 APIトークンの取得](#r2-apiトークンの取得)
    - [環境変数の設定](#環境変数の設定)
  - [環境変数一覧](#環境変数一覧)
  - [トラブルシューティング](#トラブルシューティング)
    - [デプロイ失敗](#デプロイ失敗)
    - [認証エラー](#認証エラー)
    - [R2 アクセスエラー](#r2-アクセスエラー)
  - [セキュリティについて](#セキュリティについて)
    - [パスワードハッシュ化](#パスワードハッシュ化)
    - [セキュリティヘッダー](#セキュリティヘッダー)
    - [レート制限](#レート制限)
  - [開発コマンド](#開発コマンド)
  - [ライセンス](#ライセンス)
  - [その他](#その他)

## 機能概要

- **ユーザー認証**: 認証されたユーザーのみアクセス可能
- **GPXファイル一覧表示**: R2バケット内のGPXファイルを一覧表示
- **地図上での可視化**: OpenStreetMapを使用してGPSトラックを表示
- **ファイルダウンロード**: GPXファイルのダウンロード機能
- **レスポンシブデザイン**: PC・スマートフォン両対応

## 技術スタック

- **Next.js 15** - React フレームワーク（App Router）
- **TypeScript** - 型安全な開発
- **React 19** - UI ライブラリ
- **Sass** - スタイリング
- **NextAuth v5** - 認証機能
- **Cloudflare R2** - オブジェクトストレージ
- **OpenStreetMap + Leaflet** - 地図表示
- **Argon2id** - パスワードハッシュ化
- **Vercel** - デプロイプラットフォーム

## 開発環境のセットアップ

### 1. リポジトリのクローン

```bash
git clone <your-repository-url>
cd cloud-gps-log-viewer
```

### 2. 依存関係のインストール

```bash
npm install
```

### 3. 環境変数の設定

`.env.example` を `.env.local` にコピーして設定します：

```bash
cp .env.example .env.local
```

`.env.local` を編集して各変数の値を設定します。

**ローカル開発環境の場合**、平文パスワードを設定します：

```env
AUTH_USERNAME=your_username
PASSWORD=YourSecurePassword123!  # 起動時に自動的にハッシュ化されます
```

> **注意**: ローカル開発環境では、パスワードは起動時に自動的にハッシュ化されます。手動でハッシュ化する必要はありません。

### 4. 開発サーバーの起動

```bash
npm run dev
```

http://localhost:3000 でアプリケーションにアクセスできます。

## 本番デプロイ手順 (Vercel)

基本的にVercelにGithub連携してMergeまたはPushで自動デプロイを走らせる形です。

### 事前準備

以下のものが必要です：
- GitHub アカウント
- Vercel アカウント（無料で利用可能）

### Vercel プロジェクトの作成

1. [Vercel ダッシュボード](https://vercel.com/new)にアクセス

2. **Import Git Repository** をクリック

3. リポジトリを選択して **Import** をクリック

4. プロジェクト設定を確認:
   - **Framework Preset**: Next.js
   - **Root Directory**: （空のまま）
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

5. **Deploy** をクリック（環境変数は後で設定します）

### R2バケットの作成とGPXファイルのアップロード

基本的には [M5GnssLogger](https://github.com/whitechip4/M5-GNSS-LOGGER) とセットでの使用を想定しています。
単体で使う方は以下の手順でR2バケットを作成してください。

1. **Cloudflare ダッシュボード** → **R2** → **Create bucket** をクリック

2. **バケット名を入力**
   - 例: `gps-logs`
   - グローバルに一意である必要があります

3. **リージョンを選択**
   - 最も近いリージョンを選択

4. **Create bucket** をクリック

5. **GPXファイルをアップロード**
   - 作成したバケットをクリック
   - **Upload** をクリック

### R2 APIトークンの取得

1. **R2 ダッシュボード** → **Manage R2 API Tokens** をクリック

2. **Create API Token** をクリック

3. **トークンの権限を設定**
   - **Permissions**: Object Read & Write
   - **TTL**: Unlimited（または有効期限を設定）

4. **Create Token** をクリック

5. **表示されたトークン情報をメモ**

### 環境変数の設定

**重要**: ローカル開発環境と本番環境でパスワードの設定方法が異なります。

- **ローカル開発環境**: `PASSWORD`（平文）を設定 → 起動時に自動ハッシュ化
- **本番環境**: `HASHED_PASSWORD`（ハッシュ化済み）を設定 → クラウド環境向けのセキュリティ対策

この違いがある理由：
1. **開発者体験**: ローカル開発では平文パスワードの方が簡単に扱える
2. **セキュリティ**: 本番環境では一時的であっても平文パスワードを保存すべきではない

1. **パスワードのハッシュ化**

   本番環境用のハッシュ化パスワードを生成します：

   ```bash
   npm run set-user-password "YourSecurePassword123!"
   ```

   このコマンドは：
   - Argon2idでパスワードをハッシュ化
   - `.env.local` にハッシュ値を保存
   - ターミナルにハッシュ値を表示

   表示された `HASHED_PASSWORD` の値をコピーします。

2. **Vercel で環境変数を設定**

   **Vercel ダッシュボード** → **プロジェクト** → **Settings** → **Environment Variables** に移動し、以下を追加します：

   ```bash
   # 認証設定
   AUTH_USERNAME=your_username
   HASHED_PASSWORD=<手順1でコピーしたハッシュ値>

   # NextAuth設定
   # 以下のコマンドで生成: openssl rand -base64 32
   NEXTAUTH_SECRET=<生成されたシークレット値>
   NEXTAUTH_URL=https://your-project.vercel.app

   # R2設定（メモしたトークン情報を設定）
   R2_ACCOUNT_ID=your_account_id
   R2_ACCESS_KEY_ID=your_access_key_id
   R2_SECRET_ACCESS_KEY=your_secret_access_key
   R2_BUCKET_NAME=your_bucket_name
   ```

   カスタムDNS設定をしている場合は `NEXTAUTH_URL` を適宜変更してください。

3. **各環境に適用**

   各環境変数を **Production** と **Preview** の両方に追加します。

4. **再デプロイ**

   環境変数を設定後、Vercel ダッシュボードから **Redeploy** をクリックしてデプロイし直します。

## 環境変数一覧

### パスワード設定

| 変数名 | 説明 | 使用環境 | 必須 | 例 |
|--------|------|---------|------|-----|
| `PASSWORD` | 平文パスワード（起動時に自動ハッシュ化） | ローカル開発のみ | ✅ | `MyPass123!` |
| `HASHED_PASSWORD` | 事前にハッシュ化したパスワード（`npm run set-user-password` で生成） | 本番環境のみ | ✅ | `ハッシュ値` |

> **なぜ設定方法が異なるのか？**
> - **ローカル開発**: 平文パスワードを設定するだけでよく、起動時に自動ハッシュ化されるため開発体験が良い
> - **本番環境**: 事前にハッシュ化したパスワードを使用することで、クラウド環境に平文パスワードを保存しないセキュリティ対策

### その他の環境変数

| 変数名 | 説明 | 必須 | 例 |
|--------|------|------|-----|
| `AUTH_USERNAME` | 認証ユーザー名 | ✅ | `admin` |
| `NEXTAUTH_SECRET` | NextAuth用シークレット（32文字以上） | ✅ | `ランダム文字列` |
| `NEXTAUTH_URL` | アプリケーションURL | ✅ | `https://example.vercel.app` |
| `R2_ACCOUNT_ID` | Cloudflare アカウントID | ✅ | `abc123...` |
| `R2_ACCESS_KEY_ID` | R2 アクセスキー | ✅ | `access_key` |
| `R2_SECRET_ACCESS_KEY` | R2 シークレットキー | ✅ | `secret_key` |
| `R2_BUCKET_NAME` | R2 バケット名 | ✅ | `gps-logs` |
| `R2_ENDPOINT` | R2 エンドポイント（任意） | ❌ | 自動生成 |
| `R2_CUSTOM_DOMAIN` | R2 カスタムドメイン（任意） | ❌ | `files.example.com` |

## トラブルシューティング

### デプロイ失敗

**問題**: ビルドが失敗する

**解決策**:
```bash
npm run type-check
npm run lint
npm run build
```

**問題**: 環境変数が不足している

**解決策**:
Vercel ダッシュボード → Settings → Environment Variables で全ての変数が設定されているか確認

### 認証エラー

**問題**: ログインできない

**解決策**:
- ユーザー名とパスワードが正しいか確認
- `HASHED_PASSWORD` が正しく設定されているか確認

### R2 アクセスエラー

**問題**: GPXファイルが表示されない

**解決策**:
- R2 バケット名が正しいか確認
- API トークンの権限を確認（Read & Write）

## セキュリティについて

GPSは比較的場所バレなどの機密性が高い情報のため、簡易的な認証で特定のログインユーザーのみしかアクセスできないようにしています。

### パスワードハッシュ化

パスワードはハッシュ化してVercel側に保存しておきます。

- **アルゴリズム**: Argon2id（Password Hashing Competition 優勝アルゴリズム）
- **パラメータ**:
  - メモリコスト: 64 MB
  - 時間コスト: 3反復
  - 並列度: 4レーン
  - 出力長: 32バイト

### セキュリティヘッダー

アプリケーションは以下のセキュリティヘッダーを設定します：

- `Strict-Transport-Security`: HTTPS強制（2年）
- `X-Frame-Options`: クリックジャッキング防止
- `X-Content-Type-Options`: MIMEタイプスニッフィング防止
- `X-XSS-Protection`: XSS保護
- `Referrer-Policy`: リファラー制御
- `Permissions-Policy`: 機能ポリシー（カメラ/マイク/位置情報無効化）

### レート制限

総当たり攻撃防止のため軽めのレート制限を設けています。

  - 同一IPアドレスから5分間に5回ログイン失敗で15分ブロック
  - 成功時のログインでレート制限カウンターをリセット

## 開発コマンド

```bash
# 開発サーバー起動
npm run dev

# 本番ビルド
npm run build

# 本番ビルドの実行
npm run start

# リンティング
npm run lint

# 型チェック
npm run type-check

# パスワードのハッシュ化（本番環境用）
# ローカル開発では PASSWORD を設定するだけで自動ハッシュ化されます
npm run set-user-password "<your-password>"
```

## ライセンス

このプロジェクトのライセンスについては、LICENSE ファイルを参照してください。
© OpenStreetMap contributors

## その他

Powered by Claude code and GLM-5
