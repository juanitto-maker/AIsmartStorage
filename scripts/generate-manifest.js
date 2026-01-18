#!/usr/bin/env node

/**
 * Generate manifest.json for AI models
 * Usage: node scripts/generate-manifest.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Read checksums
const checksumsPath = path.join(__dirname, '..', 'models-to-upload', 'mobile', 'checksums.json');

if (!fs.existsSync(checksumsPath)) {
  console.error('❌ checksums.json not found!');
  console.log('\nRun this first: node scripts/generate-checksums.js');
  process.exit(1);
}

const checksums = JSON.parse(fs.readFileSync(checksumsPath, 'utf8'));

// R2 base URL (you'll update this after creating bucket)
const R2_BASE_URL = process.env.R2_BASE_URL || 'https://pub-XXXXXXXX.r2.dev';

// Model configurations
const modelConfigs = {
  'smollm2-135m-q4.gguf': {
    id: 'smollm2-135m',
    name: 'SmolLM2-135M',
    description: 'AI chat assistant for file organization',
    format: 'gguf',
    category: 'text',
    features: ['Chat', 'Intent understanding', 'File suggestions'],
    requirements: { minRamMB: 512, minStorageMB: 100 },
    version: '1.0.0',
  },

  'mobileclip-fp32.onnx': {
    id: 'mobileclip',
    name: 'MobileCLIP',
    description: 'Understand image content for smart photo organization',
    format: 'onnx',
    category: 'vision',
    features: ['Semantic photo search', 'Auto-categorize images', 'Find similar photos'],
    warnings: ['May drain battery during processing'],
    requirements: { minRamMB: 1024, minStorageMB: 60 },
    version: '1.0.0',
  },

  'whisper-tiny-q8.onnx': {
    id: 'whisper-tiny',
    name: 'Whisper Tiny',
    description: 'Transcribe voice memos and audio files',
    format: 'onnx',
    category: 'audio',
    features: ['Audio transcription', 'Search voice memos', 'Podcast indexing'],
    warnings: ['Slow on mobile (~1x realtime)', 'Battery intensive'],
    requirements: { minRamMB: 1536, minStorageMB: 85 },
    version: '1.0.0',
  },

  'tesseract-eng.traineddata.gz': {
    id: 'tesseract-eng',
    name: 'Tesseract OCR (English)',
    description: 'Extract text from images and scanned documents',
    format: 'wasm',
    category: 'ocr',
    features: ['Text extraction', 'Search scanned documents', 'Screenshot text recognition'],
    requirements: { minRamMB: 768, minStorageMB: 35 },
    version: '1.0.0',
  },
};

// Generate manifest
const manifest = {
  version: '1.0.0',
  generated: new Date().toISOString(),
  baseUrl: R2_BASE_URL,
  models: {},
};

console.log('📦 Generating manifest.json...\n');

for (const [filename, config] of Object.entries(modelConfigs)) {
  const checksum = checksums[filename];

  if (!checksum) {
    console.log(`⚠️  Skipping ${filename} (no checksum found)`);
    continue;
  }

  manifest.models[config.id] = {
    ...config,
    filename,
    size: checksum.size,
    sha256: checksum.sha256,
    url: `${R2_BASE_URL}/mobile/${filename}`,
  };

  console.log(`✓ ${config.id}: ${checksum.sizeHuman}`);
}

// Write manifest to public directory
const outputPath = path.join(__dirname, '..', 'public', 'manifest.json');
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(manifest, null, 2));

console.log(`\n✅ Manifest saved to: ${outputPath}`);

// Calculate total size
const totalSize = Object.values(manifest.models).reduce((sum, m) => sum + m.size, 0);
const totalMB = (totalSize / 1024 / 1024).toFixed(1);

console.log(`\n📊 Summary:`);
console.log(`   Models: ${Object.keys(manifest.models).length}`);
console.log(`   Total size: ${totalMB} MB`);

if (R2_BASE_URL.includes('XXXXXXXX')) {
  console.log('\n⚠️  IMPORTANT: Update R2_BASE_URL in the script or set R2_BASE_URL env var!');
  console.log('   Current: ' + R2_BASE_URL);
}

console.log('\n📝 Next steps:');
console.log('   1. Create Cloudflare R2 bucket');
console.log('   2. Upload models: rclone copy models-to-upload/mobile r2:YOUR_BUCKET/mobile');
console.log('   3. Upload manifest: rclone copy public/manifest.json r2:YOUR_BUCKET/');
console.log('   4. Update R2_BASE_URL in src/lib/modelRegistry.ts');
