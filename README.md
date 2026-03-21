# Cloud GPS Log Viewer

A Next.js application that retrieves GPS log data (.gpx) stored in Cloudflare R2 cloud storage and visualizes selected files on OpenStreetMap. This project was created to visualize data from [M5GnssLogger](https://github.com/whitechip4/M5-GNSS-LOGGER).

![Main Image](readme_img/main_image.png)

## Table of Contents

- [Cloud GPS Log Viewer](#cloud-gps-log-viewer)
  - [Table of Contents](#table-of-contents)
  - [Features](#features)
  - [Tech Stack](#tech-stack)
  - [Development Setup](#development-setup)
    - [1. Clone Repository](#1-clone-repository)
    - [2. Install Dependencies](#2-install-dependencies)
    - [3. Configure Environment Variables](#3-configure-environment-variables)
    - [4. Start Development Server](#4-start-development-server)
  - [Production Deployment (Vercel)](#production-deployment-vercel)
    - [Prerequisites](#prerequisites)
    - [Create Vercel Project](#create-vercel-project)
    - [Create R2 Bucket and Upload GPX Files](#create-r2-bucket-and-upload-gpx-files)
    - [Get R2 API Token](#get-r2-api-token)
    - [Configure Environment Variables](#configure-environment-variables)
  - [Environment Variables](#environment-variables)
  - [Troubleshooting](#troubleshooting)
    - [Deployment Failure](#deployment-failure)
    - [Authentication Error](#authentication-error)
    - [R2 Access Error](#r2-access-error)
  - [Security](#security)
    - [Password Hashing](#password-hashing)
    - [Security Headers](#security-headers)
    - [Rate Limiting](#rate-limiting)
  - [Development Commands](#development-commands)
  - [License](#license)
  - [Credits](#credits)

## Features

- **User Authentication**: Access restricted to authenticated users only
- **GPX File List**: Display list of GPX files in R2 bucket
- **Map Visualization**: Display GPS tracks using OpenStreetMap
- **File Download**: Download GPX files functionality
- **Responsive Design**: Compatible with both PC and smartphones

## Tech Stack

- **Next.js 15** - React framework (App Router)
- **TypeScript** - Type-safe development
- **React 19** - UI library
- **Sass** - Styling
- **NextAuth v5** - Authentication
- **Cloudflare R2** - Object storage
- **OpenStreetMap + Leaflet** - Map display
- **Argon2id** - Password hashing
- **Vercel** - Deployment platform

## Development Setup

### 1. Clone Repository

```bash
git clone <your-repository-url>
cd cloud-gps-log-viewer
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Edit `.env.local` to configure each variable.

**For local development**, set a plain text password:

```env
AUTH_USERNAME=your_username
PASSWORD=YourSecurePassword123!  # Will be automatically hashed on startup
```

> **Note**: In local development, the password is automatically hashed on startup. You don't need to manually hash it.

### 4. Start Development Server

```bash
npm run dev
```

Access the application at http://localhost:3000

## Production Deployment (Vercel)

The basic setup uses GitHub integration with Vercel for automatic deployment on merge or push.

### Prerequisites

You will need:
- GitHub account
- Vercel account (free tier available)

### Create Vercel Project

1. Go to [Vercel Dashboard](https://vercel.com/new)

2. Click **Import Git Repository**

3. Select your repository and click **Import**

4. Configure project settings:
   - **Framework Preset**: Next.js
   - **Root Directory**: (leave empty)
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`

5. Click **Deploy** (environment variables will be configured later)

### Create R2 Bucket and Upload GPX Files

This is designed to be used with [M5GnssLogger](https://github.com/whitechip4/M5-GNSS-LOGGER). If using standalone, follow these steps to create an R2 bucket:

1. **Cloudflare Dashboard** → **R2** → **Create bucket**

2. **Enter bucket name**
   - Example: `gps-logs`
   - Must be globally unique

3. **Select region**
   - Choose the region closest to you

4. Click **Create bucket**

5. **Upload GPX files**
   - Click on the created bucket
   - Click **Upload**

### Get R2 API Token

1. **R2 Dashboard** → Click **Manage R2 API Tokens**

2. Click **Create API Token**

3. **Set token permissions**
   - **Permissions**: Object Read & Write
   - **TTL**: Unlimited (or set expiration)

4. Click **Create Token**

5. **Note the displayed token information**

### Configure Environment Variables

**Important**: Local development and production use different password configuration methods.

- **Local Development**: Set `PASSWORD` (plain text) → Auto-hashed on startup
- **Production**: Set `HASHED_PASSWORD` (pre-hashed) → More secure for cloud environment

This difference exists because:
1. **Developer Experience**: Plain text in local dev is easier to work with
2. **Security**: Production should never store plain text passwords, even temporarily

1. **Generate hashed password**

   Generate a hashed password for production:

   ```bash
   npm run set-user-password "YourSecurePassword123!"
   ```

   This will:
   - Hash your password using Argon2id
   - Update `.env.local` with the hash
   - Display the hash value in terminal

   Copy the displayed `HASHED_PASSWORD` value.

2. **Configure environment variables in Vercel**

   Go to **Vercel Dashboard** → **Project** → **Settings** → **Environment Variables**, then add:

   ```bash
   # Authentication settings
   AUTH_USERNAME=your_username
   HASHED_PASSWORD=<hash copied from step 1>

   # NextAuth settings
   # Generate with: openssl rand -base64 32
   NEXTAUTH_SECRET=<generated_secret_value>
   NEXTAUTH_URL=https://your-project.vercel.app

   # R2 settings (use noted token information)
   R2_ACCOUNT_ID=your_account_id
   R2_ACCESS_KEY_ID=your_access_key_id
   R2_SECRET_ACCESS_KEY=your_secret_access_key
   R2_BUCKET_NAME=your_bucket_name
   ```

   Adjust `NEXTAUTH_URL` if you have custom DNS settings.

3. **Apply to environments**

   Add each environment variable to both **Production** and **Preview** environments.

4. **Redeploy**

   After configuring environment variables, click **Redeploy** in the Vercel dashboard.

3. **Import environment variables to Vercel**

   - Vercel Dashboard → Project → **Settings** → **Environment Variables**
   - Click **Upload .env**
   - Drag and drop the created `.env` file
   - Apply all environment variables to both **Production** and **Preview**

4. **Redeploy**

   After configuring environment variables, click **Redeploy** in the Vercel dashboard.

## Environment Variables

### Password Configuration

| Variable | Description | Environment | Required | Example |
|----------|-------------|-------------|----------|---------|
| `PASSWORD` | Plain text password (auto-hashed on startup) | Local Dev Only | ✅ | `MyPass123!` |
| `HASHED_PASSWORD` | Pre-hashed password (use `npm run set-user-password`) | Production Only | ✅ | `hash_value` |

> **Why different methods?**
> - **Local Dev**: Plain text is convenient and auto-hashed on startup for development experience
> - **Production**: Pre-hashed password is more secure as plain text is never stored in cloud environment

### Other Environment Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `AUTH_USERNAME` | Authentication username | ✅ | `admin` |
| `NEXTAUTH_SECRET` | NextAuth secret (32+ characters) | ✅ | `random_string` |
| `NEXTAUTH_URL` | Application URL | ✅ | `https://example.vercel.app` |
| `R2_ACCOUNT_ID` | Cloudflare account ID | ✅ | `abc123...` |
| `R2_ACCESS_KEY_ID` | R2 access key | ✅ | `access_key` |
| `R2_SECRET_ACCESS_KEY` | R2 secret key | ✅ | `secret_key` |
| `R2_BUCKET_NAME` | R2 bucket name | ✅ | `gps-logs` |
| `R2_ENDPOINT` | R2 endpoint (optional) | ❌ | Auto-generated |
| `R2_CUSTOM_DOMAIN` | R2 custom domain (optional) | ❌ | `files.example.com` |

## Troubleshooting

### Deployment Failure

**Problem**: Build fails

**Solution**:
```bash
npm run type-check
npm run lint
npm run build
```

**Problem**: Missing environment variables

**Solution**:
Check Vercel Dashboard → Settings → Environment Variables to ensure all variables are configured

### Authentication Error

**Problem**: Cannot log in

**Solution**:
- Verify username and password are correct
- Check `HASHED_PASSWORD` is properly configured

### R2 Access Error

**Problem**: GPX files not displayed

**Solution**:
- Verify R2 bucket name is correct
- Check API token permissions (Read & Write)

## Security

Since GPS data can be highly confidential (location information), simple authentication is implemented to restrict access to specific logged-in users only.

### Password Hashing

Passwords are hashed and stored on Vercel.

- **Algorithm**: Argon2id (Password Hashing Competition winner)
- **Parameters**:
  - Memory cost: 64 MB
  - Time cost: 3 iterations
  - Parallelism: 4 lanes
  - Output length: 32 bytes

### Security Headers

The application sets the following security headers:

- `Strict-Transport-Security`: Force HTTPS (2 years)
- `X-Frame-Options`: Prevent clickjacking
- `X-Content-Type-Options`: Prevent MIME type sniffing
- `X-XSS-Protection`: XSS protection
- `Referrer-Policy`: Referrer control
- `Permissions-Policy`: Feature policy (camera/microphone/location disabled)

### Rate Limiting

Light rate limiting is implemented to prevent brute force attacks.

  - 5 failed login attempts from same IP within 5 minutes = 15 minute block
  - Successful login resets rate limit counter

## Development Commands

```bash
# Start development server
npm run dev

# Production build
npm run build

# Run production build
npm run start

# Linting
npm run lint

# Type checking
npm run type-check

# Generate hashed password (for production)
# For local dev, just set PASSWORD in .env.local - auto-hashing on startup
npm run set-user-password "<your-password>"
```

## License

See the LICENSE file for licensing information.
© OpenStreetMap contributors

## Credits

Powered by Claude code and GLM-5
