#!/usr/bin/env node

/**
 * Prepare Mobile Build
 *
 * Removes embedded AI models from the build to create a lightweight APK.
 * Models will be downloaded on first launch instead.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, '..');

console.log('📦 Preparing mobile build (removing embedded models)...\n');

// Directories that might contain models
const modelPaths = [
  'public/models',
  'dist/models',
  'android/app/src/main/assets/public/models',
  'Models', // Legacy model parts directory
];

let totalRemoved = 0;
let totalSize = 0;

for (const modelPath of modelPaths) {
  const fullPath = path.join(projectRoot, modelPath);

  if (!fs.existsSync(fullPath)) {
    continue;
  }

  console.log(`🔍 Checking: ${modelPath}`);

  // Get size before removal
  const size = getDirectorySize(fullPath);
  totalSize += size;

  // Remove directory
  fs.rmSync(fullPath, { recursive: true, force: true });
  totalRemoved++;

  console.log(`   ✓ Removed ${formatBytes(size)}`);
}

if (totalRemoved === 0) {
  console.log('✓ No embedded models found (already clean)');
} else {
  console.log(`\n✅ Removed ${totalRemoved} model ${totalRemoved === 1 ? 'directory' : 'directories'}`);
  console.log(`💾 Saved ${formatBytes(totalSize)} from APK size\n`);
}

console.log('📱 Ready to build lightweight APK!');
console.log('   Run: npm run android:build\n');

/**
 * Calculate directory size recursively
 */
function getDirectorySize(dirPath) {
  let size = 0;

  if (!fs.existsSync(dirPath)) {
    return 0;
  }

  const stat = fs.statSync(dirPath);
  if (stat.isFile()) {
    return stat.size;
  }

  const files = fs.readdirSync(dirPath);
  for (const file of files) {
    const filePath = path.join(dirPath, file);
    const fileStat = fs.statSync(filePath);

    if (fileStat.isDirectory()) {
      size += getDirectorySize(filePath);
    } else {
      size += fileStat.size;
    }
  }

  return size;
}

/**
 * Format bytes to human-readable string
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}
