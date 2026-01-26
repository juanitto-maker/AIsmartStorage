# Two-Tier Architecture - Quick Start Guide

## 🎯 Overview

Transform Smart Storage AI from a **94MB APK** to a **15-20MB base APK** with on-demand AI module downloads from Cloudflare R2.

### Current State
- APK: 94MB (includes embedded SmolLM2)
- User downloads full app even if they don't want AI

### Target State
- **Base APK**: 15-20MB (UI + organizer + text embeddings)
- **Optional downloads**: SmolLM2 (92MB), MobileCLIP (50MB), Whisper (75MB), Tesseract (30MB)
- Users only download what they need

---

## 📦 Architecture

### Base APK (~20MB)
✅ **What's included:**
- UI (SolidJS app)
- File browser & organizer
- Rule-based organization (by type, date, size)
- Text embeddings model (~8MB) - for basic semantic search
- Download manager

❌ **What's NOT included:**
- SmolLM2 chat model (92MB) → Download on-demand
- MobileCLIP vision (50MB) → Download on-demand
- Whisper audio (75MB) → Download on-demand
- Tesseract OCR (30MB) → Download on-demand

### Text Embeddings (Embedded in Base)
**Model:** all-MiniLM-L6-v2 (ONNX format, ~8MB)
- **Purpose:** Lightweight semantic search for file names/content
- **Features:** "Find documents about taxes", "Show invoices from March"
- **Why embed?** Small size, enables core search without large downloads

### SmolLM2 (On-Demand Download)
**Model:** SmolLM2-135M-Instruct (GGUF, 92MB)
- **Purpose:** AI chat assistant for advanced file organization
- **Features:** Natural language commands, intent understanding
- **Why on-demand?** Large size, not everyone needs chat

---

## 🚀 Implementation Steps

### Step 1: Prepare Your Models

#### 1.1 Create models directory
```bash
mkdir -p models-to-upload/mobile
```

#### 1.2 Download/Prepare Models

**SmolLM2-135M:**
```bash
# Download from HuggingFace (if not already have)
cd models-to-upload/mobile
curl -L -o smollm2-135m-q4.gguf \
  https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct-GGUF/resolve/main/smollm2-135m-instruct-q4_k_m.gguf
```

**Text Embeddings (all-MiniLM-L6-v2 ONNX):**
```bash
# Download ONNX version
curl -L -o all-MiniLM-L6-v2.onnx \
  https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/main/onnx/model.onnx
```

**Optional Models (for later):**
- MobileCLIP: Convert from PyTorch to ONNX
- Whisper Tiny: Download from OpenAI, convert to ONNX
- Tesseract: Download language data files

#### 1.3 Generate SHA256 Checksums
```bash
npm run models:checksums
```

Output:
```
📁 Scanning directory: models-to-upload/mobile

🔐 Calculating SHA256 checksums...

  smollm2-135m-q4.gguf (92 MB)... ✓ 2.3s
    SHA256: a1b2c3d4e5f6...

✅ Checksums saved to: models-to-upload/mobile/checksums.json
```

---

### Step 2: Setup Cloudflare R2

**Full guide:** See `docs/R2_SETUP_GUIDE.md`

#### Quick steps:
```bash
# 1. Create account at dash.cloudflare.com
# 2. Enable R2 (free tier)
# 3. Create bucket: "smart-storage-ai-models"
# 4. Enable public access → Copy public URL
# 5. Configure CORS (see R2_SETUP_GUIDE.md)
```

**Your R2 Public URL will look like:**
```
https://pub-abc123xyz.r2.dev
```

Save this URL - you'll need it in Step 4!

---

### Step 3: Upload Models to R2

#### Option A: Rclone (Recommended)

**Configure rclone:**
```bash
rclone config
# Follow prompts to add "r2" remote (see R2_SETUP_GUIDE.md)
```

**Upload:**
```bash
npm run models:upload
```

This runs `scripts/upload-to-r2.sh` which:
- Uploads all models to R2
- Verifies checksums
- Shows confirmation

#### Option B: Web Dashboard

1. Go to Cloudflare R2 dashboard
2. Click your bucket
3. Create folder: `mobile`
4. Upload files manually
5. Verify public URLs work

---

### Step 4: Generate Manifest

```bash
# Set your R2 public URL
export R2_BASE_URL=https://pub-abc123xyz.r2.dev

# Generate manifest.json
npm run models:manifest
```

Output:
```
📦 Generating manifest.json...

✓ smollm2-135m: 92 MB
✓ mobileclip: 50 MB

✅ Manifest saved to: public/manifest.json

📊 Summary:
   Models: 2
   Total size: 142 MB
```

**Upload manifest to R2:**
```bash
rclone copy public/manifest.json r2:smart-storage-ai-models/
```

---

### Step 5: Update App Code

#### 5.1 Create `.env` file
```bash
# /home/user/AIsmartStorage/.env
VITE_R2_BASE_URL=https://pub-abc123xyz.r2.dev
```

#### 5.2 Create Model Registry

I'll create the implementation files next. The key files are:
- `src/lib/modelRegistry.ts` - Model catalog
- `src/lib/systemCapabilities.ts` - RAM/storage detection
- `src/lib/modelDownloader.ts` - Download manager
- `src/lib/crypto.ts` - SHA256 verification
- `src/components/Settings/ModuleManager.tsx` - UI

---

### Step 6: Test

#### 6.1 Build APK
```bash
npm run android:build
```

Verify APK size:
```bash
ls -lh android/app/build/outputs/apk/debug/app-debug.apk
# Should be ~15-20MB (not 94MB!)
```

#### 6.2 Install & Test
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

**Test flow:**
1. Open app
2. Go to Settings → AI Modules
3. See SmolLM2 listed as "Not installed"
4. Click "Download (92MB)"
5. See progress bar
6. Verify download from R2 (check DevTools network tab)
7. After download, verify SmolLM2 works in chat

---

## 🎯 Implementation Checklist

### Phase 1: Infrastructure ✅
- [ ] Create models directory structure
- [ ] Download models (SmolLM2, text embeddings)
- [ ] Generate SHA256 checksums
- [ ] Create Cloudflare R2 bucket
- [ ] Configure public access & CORS
- [ ] Upload models to R2
- [ ] Generate and upload manifest.json
- [ ] Verify R2 public URLs work

### Phase 2: Code Implementation 🚧
- [ ] Create `src/lib/modelRegistry.ts`
- [ ] Create `src/lib/systemCapabilities.ts`
- [ ] Create `src/lib/modelDownloader.ts`
- [ ] Create `src/lib/crypto.ts`
- [ ] Create `src/lib/features.ts` (feature gates)
- [ ] Create `src/components/Settings/ModuleManager.tsx`
- [ ] Update existing AI loader to use download manager
- [ ] Remove embedded model from build process
- [ ] Add text embeddings model to base APK

### Phase 3: Testing 🧪
- [ ] Build APK without embedded models
- [ ] Verify APK size <20MB
- [ ] Test model download flow
- [ ] Test SHA256 verification
- [ ] Test resume on network failure
- [ ] Test model deletion
- [ ] Test feature gates (chat requires SmolLM2)
- [ ] Test on low-RAM device (2GB)

### Phase 4: Production 🚀
- [ ] Create release APK
- [ ] Sign APK
- [ ] Test on multiple devices
- [ ] Update README with new architecture
- [ ] Publish to GitHub releases / F-Droid / Play Store

---

## 📊 Expected Results

### APK Sizes
| Version | Size | What's Included |
|---------|------|-----------------|
| **Current** | 94MB | SmolLM2 embedded + app |
| **Base APK** | 15-20MB | App + text embeddings |
| **Base + SmolLM2** | 107-112MB | After downloading chat model |
| **Base + All Modules** | 262MB | All AI capabilities |

### User Experience

**First Install (No WiFi):**
- Download: 15-20MB APK
- Features: File browser, manual organization, basic search
- Time: ~30 seconds on 4G

**First Install (WiFi available):**
- Download: 15-20MB APK
- Optional: Download SmolLM2 (92MB) if user wants chat
- Features: Full AI capabilities if opted in
- Time: ~30 seconds APK + ~2 minutes SmolLM2

**Storage Conscious User:**
- Download: Only base APK (15-20MB)
- Skip: All AI modules
- Features: Manual organization still works perfectly
- Savings: 227MB compared to current

---

## 🔧 Helper Scripts

**Generate checksums:**
```bash
npm run models:checksums
# Creates models-to-upload/mobile/checksums.json
```

**Generate manifest:**
```bash
npm run models:manifest
# Creates public/manifest.json
```

**Upload to R2:**
```bash
npm run models:upload
# Uploads all models + manifest to R2
```

---

## 🆘 Troubleshooting

### "APK still 94MB after build"
- ❌ Model still in `public/models/` or `android/assets/`
- ✅ Remove model before build
- ✅ Check `.capacitorignore` excludes models

### "Download fails with 403"
- ❌ R2 bucket not public
- ✅ Enable public access in R2 settings

### "CORS error in WebView"
- ❌ CORS not configured on R2
- ✅ Add CORS policy (see R2_SETUP_GUIDE.md)

### "Checksum verification fails"
- ❌ File corrupted during upload
- ✅ Re-upload with `rclone --checksum`

---

## 📚 References

- **Full R2 Guide:** `docs/R2_SETUP_GUIDE.md`
- **Scripts:** `scripts/generate-checksums.js`, `scripts/generate-manifest.js`, `scripts/upload-to-r2.sh`
- **Spec:** `Context/Docs/SMART_STORAGE_AI_SPEC.md`
- **Roadmap:** `ROADMAP.md`

---

## ✅ Ready to Start?

**Next:** I'll create the implementation code (modelRegistry, downloader, UI components).

Just say **"implement the code"** and I'll start building! 🚀
