# Cloudflare R2 Setup Guide for Smart Storage AI

## What is Cloudflare R2?
- S3-compatible object storage (like AWS S3)
- **FREE tier**: 10GB storage, 10 million Class A operations/month, 1 million Class B
- **No egress fees** (unlike S3) - perfect for model downloads
- Global CDN distribution

---

## Step 1: Create Cloudflare Account & R2 Bucket

### 1.1 Sign up for Cloudflare
1. Go to https://dash.cloudflare.com/sign-up
2. Create free account
3. Verify email

### 1.2 Enable R2
1. Login to Cloudflare Dashboard: https://dash.cloudflare.com
2. Click **R2** in left sidebar
3. Click **"Purchase R2 Plan"** (free tier is default)
4. Accept terms

### 1.3 Create Bucket
1. Click **"Create bucket"**
2. **Bucket name**: `smart-storage-ai-models`
   - Must be globally unique
   - Lowercase, numbers, hyphens only
   - Example: `smart-storage-ai-models-YOUR_SUFFIX`
3. **Location**: Automatic (Cloudflare chooses nearest)
4. Click **"Create bucket"**

---

## Step 2: Configure Public Access

### 2.1 Enable Public Access
1. Click on your bucket name
2. Go to **Settings** tab
3. Scroll to **"Public access"**
4. Click **"Allow Access"**
5. Copy the **Public Bucket URL**
   - Example: `https://pub-abc123xyz.r2.dev`
   - This is your base URL for model downloads!

### 2.2 Configure CORS (Important!)
1. In bucket settings, scroll to **"CORS policy"**
2. Click **"Edit CORS policy"**
3. Paste this configuration:

```json
[
  {
    "AllowedOrigins": ["*"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["Content-Length", "Content-Range", "ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

4. Click **"Save"**

**Why?** This allows your app (running in WebView) to download models from R2.

---

## Step 3: Upload Models

### Option A: Web Dashboard (Easiest for First Upload)

1. In your bucket, click **"Upload"**
2. Create folder structure:
   - Click **"Create folder"** → Name: `mobile`
   - Click into `mobile/` folder
3. Click **"Upload files"**
4. Select your model files:
   - `smollm2-135m-q4.gguf` (92MB)
   - `mobileclip-fp32.onnx` (50MB)
   - `whisper-tiny-q8.onnx` (75MB)
   - etc.
5. Wait for upload to complete
6. Click on each file → Copy **"Public URL"**

**Example Public URLs:**
```
https://pub-abc123xyz.r2.dev/mobile/smollm2-135m-q4.gguf
https://pub-abc123xyz.r2.dev/mobile/mobileclip-fp32.onnx
```

### Option B: Rclone (CLI - For Automation)

#### B.1 Install Rclone
```bash
# Linux/Mac
curl https://rclone.org/install.sh | sudo bash

# Windows (via Chocolatey)
choco install rclone
```

#### B.2 Generate R2 API Token
1. In Cloudflare Dashboard, go to **R2**
2. Click **"Manage R2 API Tokens"** (top right)
3. Click **"Create API token"**
4. **Token name**: `rclone-upload`
5. **Permissions**:
   - ☑ Object Read & Write
   - ☑ Bucket Read & Write (optional)
6. **TTL**: Forever (or set expiration)
7. Click **"Create API Token"**
8. **SAVE THESE VALUES** (shown once only):
   - Access Key ID: `abc123...`
   - Secret Access Key: `xyz789...`
   - Endpoint URL: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`

#### B.3 Configure Rclone
```bash
rclone config

# Follow prompts:
n) New remote
name> r2
Storage> s3
provider> Cloudflare
env_auth> false
access_key_id> <YOUR_ACCESS_KEY_ID>
secret_access_key> <YOUR_SECRET_ACCESS_KEY>
endpoint> https://<ACCOUNT_ID>.r2.cloudflarestorage.com
acl> private
# Press Enter for remaining defaults
y) Yes this is OK
q) Quit
```

#### B.4 Upload Models
```bash
# Create local models directory
mkdir -p models-to-upload/mobile

# Copy your models there
cp smollm2-135m-q4.gguf models-to-upload/mobile/
cp mobileclip-fp32.onnx models-to-upload/mobile/

# Upload to R2
rclone copy models-to-upload/mobile r2:smart-storage-ai-models/mobile \
  --progress \
  --checksum \
  --s3-chunk-size=10M

# Verify
rclone ls r2:smart-storage-ai-models/mobile
```

---

## Step 4: Get Model URLs

### 4.1 List Files in Bucket
```bash
# Via Rclone
rclone ls r2:smart-storage-ai-models/mobile

# Via Web Dashboard
# Click on bucket → Browse files
```

### 4.2 Construct Public URLs
**Format:** `https://<PUBLIC_BUCKET_URL>/<path>`

**Examples:**
```
Base URL: https://pub-abc123xyz.r2.dev

SmolLM2:
https://pub-abc123xyz.r2.dev/mobile/smollm2-135m-q4.gguf

MobileCLIP:
https://pub-abc123xyz.r2.dev/mobile/mobileclip-fp32.onnx

Whisper:
https://pub-abc123xyz.r2.dev/mobile/whisper-tiny-q8.onnx
```

### 4.3 Test Download
```bash
# Test in browser (paste URL)
https://pub-abc123xyz.r2.dev/mobile/smollm2-135m-q4.gguf

# Or via curl
curl -I https://pub-abc123xyz.r2.dev/mobile/smollm2-135m-q4.gguf

# Should return:
# HTTP/2 200
# content-length: 96468992
# content-type: application/octet-stream
```

---

## Step 5: Update App Configuration

### 5.1 Create `.env` file (Local Development)
```bash
# /home/user/AIsmartStorage/.env
VITE_R2_BASE_URL=https://pub-abc123xyz.r2.dev
```

### 5.2 Update Model Registry
Edit `src/lib/modelRegistry.ts`:

```typescript
const R2_BASE_URL = import.meta.env.VITE_R2_BASE_URL || 'https://pub-abc123xyz.r2.dev';

export const MODEL_REGISTRY: Record<string, ModelInfo> = {
  'smollm2-135m': {
    id: 'smollm2-135m',
    name: 'SmolLM2-135M',
    size: 96468992,
    format: 'gguf',
    url: `${R2_BASE_URL}/mobile/smollm2-135m-q4.gguf`,
    sha256: '', // We'll generate this next
    // ... rest of config
  },
  // ... other models
};
```

---

## Step 6: Generate SHA256 Checksums

### 6.1 Calculate Checksums Locally
```bash
# Linux/Mac
sha256sum models-to-upload/mobile/smollm2-135m-q4.gguf

# Windows (PowerShell)
Get-FileHash -Algorithm SHA256 models-to-upload/mobile/smollm2-135m-q4.gguf

# Output example:
# a1b2c3d4e5f6... smollm2-135m-q4.gguf
```

### 6.2 Add to Model Registry
```typescript
'smollm2-135m': {
  // ...
  sha256: 'a1b2c3d4e5f6...',
},
```

### 6.3 Generate manifest.json (Optional)
```bash
node scripts/generate-manifest.js
```

This creates `public/manifest.json`:
```json
{
  "version": "1.0.0",
  "models": {
    "smollm2-135m": {
      "url": "https://pub-abc123xyz.r2.dev/mobile/smollm2-135m-q4.gguf",
      "size": 96468992,
      "sha256": "a1b2c3d4e5f6..."
    }
  }
}
```

Upload to R2:
```bash
rclone copy public/manifest.json r2:smart-storage-ai-models/
```

---

## Step 7: Test in App

### 7.1 Build & Run
```bash
npm run android:build
# Install APK on device
# Go to Settings → AI Modules
# Click "Download" on SmolLM2
```

### 7.2 Check Network Tab (Chrome DevTools)
1. Connect Android device via USB
2. Chrome → `chrome://inspect`
3. Click "inspect" on Smart Storage AI
4. Go to Network tab
5. Trigger download
6. Verify request goes to R2 URL

---

## Troubleshooting

### ❌ 403 Forbidden
**Cause:** Public access not enabled
**Fix:** Bucket Settings → Public access → Allow Access

### ❌ CORS Error in WebView
**Cause:** CORS policy missing or incorrect
**Fix:** Add CORS policy (see Step 2.2)

### ❌ Download Fails / Timeout
**Cause:** Large file, slow connection
**Fix:** Implement chunked downloads (already in code)

### ❌ Checksum Mismatch
**Cause:** File corrupted during upload
**Fix:** Re-upload with `rclone --checksum` flag

---

## Cost Estimate (Free Tier)

**Cloudflare R2 Free Tier:**
- 10GB storage (enough for ~40 models)
- 1 million Class B operations/month (downloads)
- **No egress fees** ⭐

**Example Usage:**
- 4 models @ 50MB each = 200MB storage
- 10,000 downloads/month = 10,000 Class B ops
- **Cost: $0.00** (within free tier)

**Paid Beyond Free Tier:**
- $0.015/GB storage/month
- $4.50 per million Class B operations
- **Still NO egress fees**

---

## Next Steps

1. ✅ Create bucket
2. ✅ Upload models
3. ✅ Get public URLs
4. ✅ Update `modelRegistry.ts`
5. ✅ Generate checksums
6. ✅ Test download in app

---

## Quick Reference

**Your R2 Configuration:**
```
Bucket Name: smart-storage-ai-models
Public URL: https://pub-abc123xyz.r2.dev
CORS: Enabled (GET, HEAD)

Models:
- /mobile/smollm2-135m-q4.gguf
- /mobile/mobileclip-fp32.onnx
- /mobile/whisper-tiny-q8.onnx
- /mobile/tesseract-eng.traineddata.gz
```

**Update in code:**
```typescript
// src/lib/modelRegistry.ts
const R2_BASE_URL = 'https://pub-abc123xyz.r2.dev';
```

**Test download:**
```bash
curl -I https://pub-abc123xyz.r2.dev/mobile/smollm2-135m-q4.gguf
```

Done! 🎉
