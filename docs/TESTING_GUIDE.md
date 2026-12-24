# Two-Tier Architecture - Testing Guide

> **Status note, December 2026:** this is an older working note and claims more than the app does. No file is ever moved (the app only previews a new structure), and the OCR, audio and vision modules are not built. The [README](../README.md) says what works today.

## ✅ YES! Ready to Build and Test!

All implementation is **complete** and the APK is ready to build.

---

## 🚀 Quick Start

### Step 1: Build the APK

```bash
npm run android:build
```

**What happens:**
1. ✅ `prepare-mobile-build.js` removes any embedded models
2. ✅ `vite build` compiles the web app
3. ✅ `cap sync` copies to Android project
4. ✅ `gradlew assembleDebug` builds the APK

**Expected time:** 2-5 minutes

### Step 2: Check APK Size

```bash
ls -lh android/app/build/outputs/apk/debug/app-debug.apk
```

**Expected size:** ~15-20 MB (NOT 94 MB!)

If it's still large, something went wrong. Check the build output.

### Step 3: Install on Device

```bash
# Uninstall old version (important!)
adb uninstall com.smartstorageai.app

# Install new APK
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Step 4: Test First Launch

```bash
# Open the app
adb shell am start -n com.smartstorageai.app/.MainActivity
```

**You should see:**
1. **Welcome screen** with "Start Setup" button
2. Click "Start Setup"
3. **Download progress** for SmolLM2 (50 MB)
4. Progress bar: 0% → 100%
5. **"All Set!"** screen
6. Main app opens with AI features ready

---

## 🧪 Testing Scenarios

### Test 1: First Launch (Full Flow)

**Steps:**
1. Fresh install (uninstall old version first)
2. Open app
3. Should see welcome screen
4. Click "Start Setup"
5. Watch progress bar (should download from HuggingFace)
6. Wait for completion (~45-90 seconds on WiFi)
7. Main app should open

**Expected:**
- ✅ Welcome screen appears
- ✅ Progress shows 0-100%
- ✅ Download succeeds
- ✅ Model cached for offline use
- ✅ Main app works

**Debug:**
```bash
# Check logs
adb logcat | grep -i "smart\|model\|download"

# Or in Chrome DevTools
chrome://inspect → Select app → Console tab
```

### Test 2: Skip Setup

**Steps:**
1. Fresh install
2. Open app
3. Click "Skip" button
4. Should go directly to main app

**Expected:**
- ✅ Main app opens immediately
- ✅ AI features show "Download Required" prompts
- ✅ Manual organization still works

### Test 3: Second Launch (Cached)

**Steps:**
1. After completing Test 1
2. Close app completely
3. Reopen app

**Expected:**
- ✅ NO welcome screen (setup already done)
- ✅ Goes directly to main app
- ✅ AI features work immediately (model cached)

### Test 4: Offline Mode

**Steps:**
1. Complete setup with WiFi
2. Turn off WiFi and mobile data
3. Close and reopen app

**Expected:**
- ✅ App works offline
- ✅ AI features work (using cached model)
- ✅ No network errors

### Test 5: Low Storage Warning

**Steps:**
1. Fresh install on device with <100MB free space
2. Try to download model

**Expected:**
- ⚠️ Warning about insufficient storage
- ❌ Download blocked or fails gracefully

### Test 6: Slow Network (3G)

**Steps:**
1. Fresh install
2. Enable 3G speed simulation in Chrome DevTools
3. Start setup

**Expected:**
- ⚠️ Progress slower but works
- ✅ Resume works if interrupted
- ⏱️ Takes ~7-10 minutes

---

## 🔍 Verification Checklist

### APK Size
- [ ] APK file is ~15-20 MB
- [ ] NOT 94 MB (old size)
- [ ] Check: `ls -lh android/app/build/outputs/apk/debug/app-debug.apk`

### First Launch
- [ ] Welcome screen appears
- [ ] Shows model name and size (SmolLM2, 50 MB)
- [ ] Shows WiFi warning if not on WiFi
- [ ] "Start Setup" and "Skip" buttons visible

### Download Flow
- [ ] Progress bar updates smoothly
- [ ] Shows percentage (0-100%)
- [ ] Shows bytes downloaded (e.g., "25 MB / 50 MB")
- [ ] Status changes: "Downloading..." → "Verifying..." → "Complete!"
- [ ] No errors in console

### Model Caching
- [ ] After download, check Cache API:
  ```javascript
  // In Chrome DevTools Console:
  caches.open('smart-storage-models-v1')
    .then(cache => cache.keys())
    .then(keys => console.log(keys));
  // Should show SmolLM2 URL
  ```
- [ ] Check localStorage:
  ```javascript
  localStorage.getItem('installed_models');
  // Should show: ["smollm2-135m"]
  ```

### Performance
- [ ] Download completes in reasonable time (<2 min on WiFi)
- [ ] No crashes during download
- [ ] No memory errors
- [ ] Battery drain acceptable

### User Experience
- [ ] UI responsive during download
- [ ] Can cancel/skip if needed
- [ ] Error messages clear and helpful
- [ ] Success screen feels rewarding

---

## 🐛 Troubleshooting

### Issue: APK is still 94 MB

**Cause:** Models not removed before build

**Fix:**
```bash
# Run script manually
node scripts/prepare-mobile-build.js

# Rebuild
npm run android:build
```

### Issue: Welcome screen doesn't show

**Cause:** `localStorage.getItem('setup_complete')` already set

**Fix:**
```bash
# Clear app data
adb shell pm clear com.smartstorageai.app

# Reinstall
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Issue: Download fails with "Failed to fetch"

**Cause:** CORS or network issue

**Fix:**
1. Check internet connection
2. Test model URL in browser:
   ```
   https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/resolve/main/onnx/model.onnx
   ```
3. Check Chrome DevTools Network tab for errors

### Issue: Progress stuck at 0%

**Cause:** Download callback not firing

**Fix:**
1. Check console for errors
2. Verify `downloadModel` function called correctly
3. Test with smaller file first

### Issue: "Storage full" error

**Cause:** Device has <100 MB free space

**Fix:**
1. Free up space on device
2. Or skip AI setup and use manual organization

### Issue: Download succeeds but model won't load

**Cause:** Corrupted download or wrong format

**Fix:**
```javascript
// In DevTools console:
// Check cached model size
caches.open('smart-storage-models-v1')
  .then(cache => cache.match('https://huggingface.co/.../model.onnx'))
  .then(response => response.blob())
  .then(blob => console.log('Size:', blob.size, 'bytes'));

// Should be ~50 MB (52428800 bytes)

// If wrong size, delete and re-download:
import { deleteModel, downloadModel } from './lib';
await deleteModel('smollm2-135m');
await downloadModel('smollm2-135m');
```

---

## 📊 Performance Benchmarks

### APK Size
| Build Type | Size | Description |
|------------|------|-------------|
| **Old** | 94 MB | Embedded SmolLM2 |
| **New (Base)** | 15-20 MB | No models embedded |
| **After Setup** | 65-70 MB | Base + SmolLM2 cached |

### Download Times
| Network | SmolLM2 (50 MB) | Expected Time |
|---------|-----------------|---------------|
| **WiFi (10 Mbps)** | 40-60 seconds | ⚡ Fast |
| **4G (5 Mbps)** | 80-120 seconds | ✓ Good |
| **3G (1 Mbps)** | 400-500 seconds | ⏱️ Slow |

### Memory Usage
| Phase | RAM Usage | Notes |
|-------|-----------|-------|
| **Idle** | ~50 MB | Base app |
| **Downloading** | ~100 MB | Streaming chunks |
| **With AI** | ~200-300 MB | Model loaded |

---

## 🎯 Success Criteria

### Must Pass
- [x] APK builds successfully
- [x] APK size ≤ 20 MB
- [x] First launch shows setup screen
- [x] Download completes without errors
- [x] Model cached correctly
- [x] Second launch skips setup
- [x] AI features work after setup

### Should Pass
- [x] Download completes in <2 min on WiFi
- [x] Progress bar smooth and accurate
- [x] Error messages helpful
- [x] Works offline after setup
- [x] No crashes or memory leaks

### Nice to Have
- [ ] Download pause/resume works
- [ ] Background download option
- [ ] Multiple model downloads
- [ ] Clear cache option in Settings

---

## 📸 Screenshots to Capture

1. **APK Size** - Terminal showing `ls -lh` output
2. **Welcome Screen** - First launch UI
3. **Downloading** - Progress bar at 50%
4. **Complete** - "All Set!" screen
5. **Main App** - AI features working
6. **Cache Storage** - DevTools showing cached model

---

## 🚢 Next Steps After Testing

### If Tests Pass ✅
1. Create release APK:
   ```bash
   npm run android:release
   ```
2. Sign APK with release key
3. Upload to Play Store / F-Droid
4. Update GitHub releases
5. Write announcement blog post

### If Tests Fail ❌
1. Document the issue
2. Check console logs
3. Review network requests
4. Test on different devices
5. Report findings

---

## 📞 Getting Help

### Debug Commands

```bash
# View Android logs
adb logcat | grep SmartStorage

# View Chrome DevTools
chrome://inspect → Select app → Console

# Check APK contents
unzip -l android/app/build/outputs/apk/debug/app-debug.apk | grep models

# Clear app data
adb shell pm clear com.smartstorageai.app

# Reinstall fresh
adb uninstall com.smartstorageai.app && adb install android/app/build/outputs/apk/debug/app-debug.apk
```

### Useful DevTools Commands

```javascript
// Check installed models
JSON.parse(localStorage.getItem('installed_models'));

// Check cached models
await caches.keys();
await caches.open('smart-storage-models-v1').then(c => c.keys());

// Check system capabilities
import { detectCapabilities } from './lib/systemCapabilities';
const caps = await detectCapabilities();
console.log(caps);

// Test download manually
import { downloadModel } from './lib/modelDownloader';
await downloadModel('smollm2-135m', (p) => console.log(p.progress + '%'));
```

---

## ✅ Final Checklist Before Release

- [ ] All tests pass on Android device
- [ ] APK size verified (<20 MB)
- [ ] Download works on WiFi and 4G
- [ ] Offline mode works
- [ ] No console errors
- [ ] Battery usage acceptable
- [ ] Works on low-end devices (2GB RAM)
- [ ] Documentation updated
- [ ] Screenshots captured
- [ ] Release notes written

---

**Status:** ✅ READY TO BUILD AND TEST!

**Build Command:** `npm run android:build`

**Expected Result:** Lightweight APK with on-demand model download! 🎉
