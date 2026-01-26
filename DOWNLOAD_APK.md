# 📥 Download APK - Two-Tier Architecture Build

## 🚀 Automatic Build via GitHub Actions

The APK is automatically built and released via GitHub Actions. **No terminal needed!**

---

## 📦 How to Download

### Step 1: Go to Releases Page

**Direct Link:**
```
https://github.com/juanitto-maker/AIsmartStorage/releases
```

Or navigate:
1. Go to GitHub repository
2. Click **"Releases"** in the right sidebar
3. Find the latest **"Two-Tier Architecture"** release

### Step 2: Download APK

Look for a release titled:
```
Smart Storage AI - Two-Tier Architecture (Build XXX)
```

Download the file:
```
SmartStorageAI-TwoTier-YYYYMMDD-HHMMSS.apk
```

**Expected size:** ~15-20 MB (NOT 94 MB!)

### Step 3: Install on Android

1. Transfer APK to your Android device
2. Tap the APK file
3. Enable "Install from Unknown Sources" if prompted
4. Click "Install"

---

## 🎯 What to Expect After Install

### First Launch Flow

```
┌─────────────────────────────────────┐
│  1. Open App                         │
│     ↓                                │
│  2. Welcome Screen appears           │
│     "Welcome to Smart Storage AI!"   │
│     [Start Setup] [Skip]             │
│     ↓                                │
│  3. Click "Start Setup"              │
│     ↓                                │
│  4. Downloading SmolLM2 (50 MB)      │
│     Progress: ████████░░ 75%         │
│     ↓                                │
│  5. "All Set!" screen                │
│     ↓                                │
│  6. Main App with AI Ready! 🎉       │
└─────────────────────────────────────┘
```

### Download Times
- **WiFi (10 Mbps):** ~45-60 seconds
- **4G (5 Mbps):** ~80-120 seconds
- **3G (1 Mbps):** ~7-10 minutes

---

## 🔍 Verify Build Status

### Check GitHub Actions

**Direct Link:**
```
https://github.com/juanitto-maker/AIsmartStorage/actions
```

Look for:
- ✅ Green checkmark = Build succeeded
- ❌ Red X = Build failed (check logs)
- 🟡 Yellow dot = Build in progress

### Build Time
Expected: **5-10 minutes** from push to release

---

## 📊 Build Details

### What's Included in APK

**Base APK (~15-20 MB):**
- ✅ UI (SolidJS app)
- ✅ File organizer
- ✅ Download manager
- ✅ FirstLaunchSetup component
- ❌ NO AI models embedded

**Downloaded on First Launch (50 MB):**
- SmolLM2-135M (ONNX format)
- From: HuggingFace

**Optional (Settings → AI Modules):**
- CLIP Vision (84 MB) - Image understanding
- Whisper Tiny (75 MB) - Audio transcription
- Tesseract OCR (30 MB) - Text extraction

---

## 🐛 Troubleshooting

### Build Failed on GitHub Actions?

**Check the logs:**
1. Go to Actions tab
2. Click the failed workflow run
3. Expand the failed step
4. Read error message

**Common issues:**
- Missing dependencies → Check package.json
- Gradle build error → Check android/build.gradle
- Out of memory → Increase heap size in gradle.properties

### APK Size Still Large?

If APK is >50 MB:
1. Check workflow logs for "Prepare mobile build" step
2. Verify models were removed
3. Check `prepare-mobile-build.js` output

### Can't Download from Releases?

**Check:**
- Is the release marked as "Pre-release"? (Normal for testing)
- Is GitHub Actions run complete? (Check Actions tab)
- Is repository public? (Private repos need permissions)

---

## 🔧 Manual Build (If Needed)

If GitHub Actions fails, you can build locally:

```bash
# 1. Clone repository
git clone https://github.com/juanitto-maker/AIsmartStorage.git
cd AIsmartStorage

# 2. Checkout branch
git checkout claude/plan-two-tier-architecture-CfrDJ

# 3. Install dependencies
npm install

# 4. Build APK
npm run android:build

# 5. Find APK
ls -lh android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 📱 Testing Checklist

After downloading and installing:

- [ ] APK size is ~15-20 MB
- [ ] App installs successfully
- [ ] Welcome screen appears on first launch
- [ ] "Start Setup" button works
- [ ] Download progress shows (0-100%)
- [ ] Download completes without errors
- [ ] "All Set!" screen appears
- [ ] Main app opens with AI features
- [ ] Second launch skips setup (cached)
- [ ] Works offline after initial download

---

## 📚 Documentation

- **Testing Guide:** [docs/TESTING_GUIDE.md](docs/TESTING_GUIDE.md)
- **Implementation Details:** [docs/IMPLEMENTATION_COMPLETE.md](docs/IMPLEMENTATION_COMPLETE.md)
- **Quick Start:** [README_TWO_TIER.md](README_TWO_TIER.md)

---

## 🎉 Success!

Once installed and tested, you should have:

✅ Lightweight APK (79% smaller than before)
✅ Fast Play Store download
✅ On-demand AI model download
✅ Offline support after setup
✅ User choice (can skip AI)

**Branch:** `claude/plan-two-tier-architecture-CfrDJ`
**Build System:** GitHub Actions (automatic)
**Release Type:** Pre-release (for testing)

---

## 🔗 Quick Links

- **Releases:** https://github.com/juanitto-maker/AIsmartStorage/releases
- **Actions:** https://github.com/juanitto-maker/AIsmartStorage/actions
- **Repository:** https://github.com/juanitto-maker/AIsmartStorage
- **Branch:** https://github.com/juanitto-maker/AIsmartStorage/tree/claude/plan-two-tier-architecture-CfrDJ
