# 🗄️ Smart Storage AI

> **A prototype file organizer that runs on your device: type what you want and see a preview of a new folder structure. It does not move files yet.**

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Platform](https://img.shields.io/badge/Platform-Android-green.svg)]()
[![Status](https://img.shields.io/badge/Status-prototype-lightgrey.svg)]()

<!-- Screenshot: add docs/assets/screenshot.png and link it here -->

---

## ✨ What is Smart Storage AI?

Smart Storage AI is a prototype of a file organization app. Your files are not uploaded anywhere.

**Type a command:**
- *"organize by type"* (or by date, size, extension)
- *"find invoice"* (searches file names)
- *"what's taking up space?"*

**It shows a preview only.** Nothing on your device is moved, renamed or deleted: real file
operations are planned in [docs/FILE-OPS-PLAN.md](docs/FILE-OPS-PLAN.md).

---

## 🎯 Features

| Feature | What it does today |
|---------|--------------------|
| 💬 **Chat commands** | Fixed commands matched by rules; anything else gets a help card |
| 👁️ **Preview** | Shows the proposed folders. There is no Apply or Undo yet |
| 🔎 **Search** | By file name only |
| 📊 **Storage summary** | Counts and sizes by file type |
| 📱 **Platforms** | Android (Capacitor). The web build shows sample files, marked as demo files |
| 🪶 **Size** | APK about 6 MB; an optional language model about 100 MB |

**Not built:** moving files and undo, reading what is inside files (PDF, DOCX, images, audio),
semantic search, finding duplicates, suggestions from a model, and desktop builds (the Tauri
app does not compile at the moment).

---

## 🖥️ Interface

```
┌─────────────────────────────────┬─────────────────────────────┐
│                                 │                             │
│  📁 CURRENT FILES               │  💬 ASSISTANT               │
│  ├── Downloads/                 │                             │
│  │   ├── report.pdf             │  You: "Organize by type"    │
│  │   ├── photo.jpg              │                             │
│  │   └── song.mp3               │  "Here is a preview.        │
│  └── Documents/                 │  Nothing on your device     │
│                                 │  has been moved."           │
├─────────────────────────────────┤                             │
│                                 │                             │
│  👁️ PREVIEW                     │                             │
│  ├── 📄 Documents/              │  [Type your message...]     │
│  │   └── report.pdf             │                             │
│  ├── 🖼️ Images/                 │                             │
│  │   └── photo.jpg              │                             │
│  └── 🎵 Audio/                  │                             │
│      └── song.mp3               │                             │
│                                 │                             │
│  [❌ Close preview]             │                             │
│                                 │                             │
└─────────────────────────────────┴─────────────────────────────┘
```

---

## 🔒 Privacy

- **Your files are not uploaded**, and there is no account, analytics or tracking code.
- **The app does use the network:**
  - to download the optional language model from Hugging Face (about 100 MB, once; it is offered
    at first launch and only starts when you tap the button). The file is checked against a
    fixed SHA-256 before use.
  - to load two fonts from Google Fonts when you are online.
- **Android backup is on** (`allowBackup="true"`): the app's own data can be included in your
  Google account backup or copied to a new phone. That is the app's settings and, if you used an
  older version, its saved plan history with file names and paths. Your files themselves are not
  part of it.
- **Permissions:** the app asks for storage access to list your files. Its manifest also declares
  "All files access", but no screen asks for it. What the app can see without it depends on your
  Android version (not yet tested).

---

## 📦 Installation

### Android

**Test APK:** `SmartStorageAI.apk` in this repository, or the pre-releases on the Releases page.
These are **debug-signed test builds**: use them on a test device only. A published build can be
older than the code described here.

### Desktop

No desktop builds are published, and the Tauri app does not compile at the moment.

---

## 🚀 Quick Start

1. **Install** the app
2. **Grant** storage access when asked (the app lists Download, Documents, Pictures, DCIM, Music and Movies)
3. **Type** a command: *"organize by type"*
4. **Look** at the preview. Nothing is changed on your device

---

## 💬 Commands

```
"organize by type"          preview folders by file type
"organize by date"          ... by year and month
"organize by size"          ... small, medium, large
"organize by extension"     ... by extension
"find invoice"              search file names
"what's taking up space?"   storage summary
"cancel"                    close the preview
"help"                      list the commands
```

---

## 🧠 How It Works

```
Your message
    ↓
Command matcher (rules in src/utils/chatEngine.ts)
    ↓
File scanner (Android: the folders above; web and desktop: sample files, marked as such)
    ↓
Organizer rules (type, date, size, extension)
    ↓
Preview. Nothing is executed.
```

---

## 🏗️ Parts

| Part | Status |
|------|--------|
| UI (SolidJS) | Works |
| Rule-based organizer | Works, preview only |
| SmolLM2-135M through wllama (WebAssembly) | Optional download, about 100 MB. No feature uses it yet |
| CLIP, Whisper, Tesseract | Listed in the model registry; nothing runs them |
| File operations and undo | Not built |

---

## 📊 Comparison

| Feature | Smart Storage AI | Local-File-Organizer | AI File Sorter | Sparkle |
|---------|------------------|---------------------|----------------|---------|
| Android | ✅ | ❌ | ❌ | ❌ |
| Desktop | ❌ not yet | ✅ | ✅ | Mac only |
| Chat UI | ✅ | ❌ | ❌ | ❌ |
| Preview | ✅ | ❌ | ✅ | ❌ |
| Moves files | ❌ preview only | ✅ | ✅ | ✅ |
| Model Size | ~100MB, optional | 3-7GB | 3-7GB | Cloud |
| Open Source | ✅ AGPL | ✅ MIT | Partial | ❌ |
| Files stay on device | ✅ | ✅ | ✅ | ❌ |
| Content AI | ❌ | ✅ | ⚠️ | ⚠️ |

---

## 💎 Editions

There is one edition: the code in this repository. Nothing is sold, and there is no Pro edition.

**Ideas, not built:** content reading and OCR, image and audio models, custom rules, scheduled
organizing, several storage locations, database encryption.

---

## 🌐 Live Demo

Deploy the web build (it shows sample files, not yours):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/juanitto-maker/AIsmartStorage)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/juanitto-maker/AIsmartStorage)

---

## 🛠️ Building from Source

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://rustup.rs/) (latest stable) - for native builds only
- [Android Studio](https://developer.android.com/studio) (for Android builds)

### Quick Start (Web Demo)

```bash
# Clone repository
git clone https://github.com/juanitto-maker/AIsmartStorage
cd AIsmartStorage

# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

### Build for Production

```bash
# Build web version
npm run build

# Preview production build
npm run preview
```

### Android

```bash
npm run android:build   # debug APK (needs the Android SDK and a JDK)
```

### Checks

```bash
npm run typecheck
npm test
```

### Desktop (Tauri)

`npm run tauri:dev` and `npm run tauri:build` do not work yet: the Rust code uses an old
llama-cpp-2 API and the icon files are missing.

### Check an APK

```bash
# Shows who signed it (the published test builds use debug keys)
apksigner verify --print-certs SmartStorageAI.apk
```

---

## 🤝 Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

### Areas We Need Help

- 🎨 UI/UX improvements
- 📱 Platform-specific optimizations
- 🌍 Translations
- 📝 Documentation
- 🧪 Testing
- 🔌 New file type extractors

### Development Setup

```bash
# Fork and clone
git clone https://github.com/YOUR_USERNAME/smart-storage-ai
cd smart-storage-ai

# Create branch
git checkout -b feature/your-feature

# Make changes, then
git commit -m "feat: add your feature"
git push origin feature/your-feature

# Open Pull Request
```

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [File operations plan](docs/FILE-OPS-PLAN.md) | How real moving and undo would work |
| [Roadmap](ROADMAP.md) | Planned milestones |
| [Contributing](CONTRIBUTING.md) | How to contribute |

Older notes in this repository (`ROADMAP.md`, `README_TWO_TIER.md`, `docs/IMPLEMENTATION_*.md`
and others) are planning notes: they can describe features that are not built. This README is the
one to trust.

---

## 🗺️ Roadmap

| Phase | Status | Description |
|-------|--------|-------------|
| 1. Foundation | 🟡 | File browser and preview work; moving files and undo are not built |
| 2. AI Chat | 🔲 | Natural language with SmolLM |
| 3. Content | 🔲 | PDF/DOCX extraction, search |
| 4. TRM | 🔲 | Smart organization reasoning |
| 5. Pro | 🔲 | Image/audio AI, premium |
| 6. Polish | 🔲 | Cross-platform, distribution |

See [ROADMAP.md](ROADMAP.md) for detailed milestones.

---

## ❓ FAQ

**Q: Is my data private?**
> Your files are not uploaded. See [Privacy](#-privacy) for the two things that use the network and
> for what Android backup copies.

**Q: Does it use AI?**
> Commands are matched by simple rules. A small language model can be downloaded, but no feature
> uses it yet.

**Q: Can it organize my phone?**
> Not yet: it previews only.

**Q: What if it messes up my files?**
> It cannot: this version never moves, renames or deletes a file. Real moving with a real undo is
> planned in [docs/FILE-OPS-PLAN.md](docs/FILE-OPS-PLAN.md).

**Q: Why open source?**
> For a privacy app, trust requires transparency. You can audit every line of code.

---

## 📄 License

**Community Edition:** [GNU AGPLv3](LICENSE)

- ✅ Use for any purpose
- ✅ Modify and distribute
- ✅ Access source code
- ⚠️ Share modifications under same license
- ⚠️ Provide source for network services

**Pro Edition:** Source Available (audit only, not redistributable)

---

## 🙏 Acknowledgments

- [Tauri](https://tauri.app/) — Cross-platform framework
- [SmolLM](https://huggingface.co/HuggingFaceTB/SmolLM-135M) — Tiny language model
- [wllama](https://github.com/ngxson/wllama) — llama.cpp in WebAssembly
- All our [contributors](CONTRIBUTORS.md)

---

## 📬 Contact

- **Issues:** [GitHub Issues](https://github.com/[username]/smart-storage-ai/issues)
- **Discussions:** [GitHub Discussions](https://github.com/[username]/smart-storage-ai/discussions)
- **Email:** [your-email]

---

<p align="center">
  <strong>Your files. Your device. Your control.</strong>
</p>

<p align="center">
  Made with ❤️ for privacy
</p>
