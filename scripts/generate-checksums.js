#!/usr/bin/env node

/**
 * Generate SHA256 checksums for model files
 * Usage: node scripts/generate-checksums.js <models-directory>
 */

import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Get models directory from args or use default
const modelsDir = process.argv[2] || path.join(__dirname, '..', 'models-to-upload', 'mobile');

if (!fs.existsSync(modelsDir)) {
  console.error(`❌ Directory not found: ${modelsDir}`);
  console.log('\nUsage: node scripts/generate-checksums.js <models-directory>');
  process.exit(1);
}

console.log(`📁 Scanning directory: ${modelsDir}\n`);

// Calculate SHA256 for a file
function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);

    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

// Format bytes to human readable
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Process all files
async function generateChecksums() {
  const files = fs.readdirSync(modelsDir).filter(f => {
    const ext = path.extname(f).toLowerCase();
    return ['.gguf', '.onnx', '.bin', '.wasm', '.traineddata'].includes(ext);
  });

  if (files.length === 0) {
    console.log('⚠️  No model files found (.gguf, .onnx, .bin, .wasm, .traineddata)');
    return;
  }

  const checksums = {};

  console.log('🔐 Calculating SHA256 checksums...\n');

  for (const file of files) {
    const filePath = path.join(modelsDir, file);
    const stats = fs.statSync(filePath);

    process.stdout.write(`  ${file} (${formatBytes(stats.size)})... `);

    const start = Date.now();
    const hash = await sha256File(filePath);
    const duration = ((Date.now() - start) / 1000).toFixed(1);

    checksums[file] = {
      sha256: hash,
      size: stats.size,
      sizeHuman: formatBytes(stats.size),
    };

    console.log(`✓ ${duration}s`);
    console.log(`    SHA256: ${hash}`);
  }

  // Write to file
  const outputPath = path.join(modelsDir, 'checksums.json');
  fs.writeFileSync(outputPath, JSON.stringify(checksums, null, 2));

  console.log(`\n✅ Checksums saved to: ${outputPath}`);

  // Also generate TypeScript-friendly output
  console.log('\n📋 Copy this to your modelRegistry.ts:\n');
  console.log('const MODEL_CHECKSUMS = {');
  for (const [file, data] of Object.entries(checksums)) {
    const modelId = file.replace(/\.(gguf|onnx|bin|wasm|traineddata).*$/, '').replace(/[.-]/g, '_');
    console.log(`  '${modelId}': {`);
    console.log(`    sha256: '${data.sha256}',`);
    console.log(`    size: ${data.size},`);
    console.log(`  },`);
  }
  console.log('};');
}

// Run
generateChecksums().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
