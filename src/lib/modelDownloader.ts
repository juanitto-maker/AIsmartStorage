/**
 * Model Downloader
 *
 * Handles downloading AI models with progress tracking, caching, and verification.
 * Uses Cache API for persistent storage across app sessions.
 */

import { getModel, type ModelInfo } from './modelRegistry';
import { sha256Blob } from './crypto';

export interface DownloadProgress {
  modelId: string;
  downloaded: number;
  total: number;
  progress: number; // 0-100
  status: 'downloading' | 'verifying' | 'complete' | 'error';
  error?: string;
}

export type DownloadCallback = (progress: DownloadProgress) => void;

// Cache configuration
const CACHE_NAME = 'smart-storage-models-v1';
const INSTALLED_MODELS_KEY = 'installed_models';

/** A model file that is not the one the registry pins */
export class ModelChecksumError extends Error {
  constructor(model: ModelInfo) {
    super(
      `${model.name}: the file does not match its checksum, so it was not used. Please download it again.`
    );
    this.name = 'ModelChecksumError';
  }
}

/**
 * Throw unless the blob is exactly the file the registry pins. A model without
 * a checksum cannot be verified, so it is refused too.
 */
export async function assertModelChecksum(model: ModelInfo, blob: Blob): Promise<void> {
  if (!model.sha256) {
    throw new Error(`${model.name} has no checksum yet, so it cannot be used.`);
  }
  if ((await sha256Blob(blob)) !== model.sha256.toLowerCase()) {
    throw new ModelChecksumError(model);
  }
}

/** The cache keys a model may be stored under: the current URL, then older ones */
function cacheKeys(model: ModelInfo): string[] {
  return [model.url, ...(model.legacyUrls ?? [])];
}

/** The cached response for a model, not yet verified */
async function matchCached(model: ModelInfo): Promise<Response | undefined> {
  const cache = await caches.open(CACHE_NAME);
  for (const key of cacheKeys(model)) {
    const response = await cache.match(key);
    if (response) return response;
  }
  return undefined;
}

/**
 * Get list of installed models
 */
export function getInstalledModels(): string[] {
  try {
    const installed = localStorage.getItem(INSTALLED_MODELS_KEY);
    return installed ? JSON.parse(installed) : [];
  } catch (error) {
    console.error('Failed to get installed models:', error);
    return [];
  }
}

/**
 * Mark model as installed
 */
function markAsInstalled(modelId: string): void {
  try {
    const installed = getInstalledModels();
    if (!installed.includes(modelId)) {
      installed.push(modelId);
      localStorage.setItem(INSTALLED_MODELS_KEY, JSON.stringify(installed));
    }
  } catch (error) {
    console.error('Failed to mark model as installed:', error);
  }
}

/**
 * Mark model as uninstalled
 */
function markAsUninstalled(modelId: string): void {
  try {
    const installed = getInstalledModels();
    const filtered = installed.filter(id => id !== modelId);
    localStorage.setItem(INSTALLED_MODELS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to mark model as uninstalled:', error);
  }
}

/**
 * Check if model is installed
 */
export function isModelInstalled(modelId: string): boolean {
  return getInstalledModels().includes(modelId);
}

/**
 * Download a model with progress tracking
 *
 * @param modelId - ID of the model to download
 * @param onProgress - Optional callback for progress updates
 * @returns Promise that resolves to true if download succeeded
 */
export async function downloadModel(
  modelId: string,
  onProgress?: DownloadCallback
): Promise<boolean> {
  const model = getModel(modelId);
  if (!model) {
    console.error(`Model ${modelId} not found in registry`);
    return false;
  }

  const notifyProgress = (progress: Partial<DownloadProgress>) => {
    if (onProgress) {
      onProgress({
        modelId,
        downloaded: 0,
        total: model.size,
        progress: 0,
        status: 'downloading',
        ...progress,
      });
    }
  };

  try {
    // Do not spend the user's data on a file that could not be verified
    if (!model.sha256) {
      throw new Error(`${model.name} has no checksum yet, so it cannot be used.`);
    }

    console.log(`Starting download: ${model.name} (${model.sizeHuman})`);
    notifyProgress({ status: 'downloading', progress: 0 });

    // Fetch with progress tracking
    const response = await fetch(model.url);
    if (!response.ok) {
      throw new Error(`Download failed: ${response.status} ${response.statusText}`);
    }

    // Get content length
    const contentLength = response.headers.get('content-length');
    const total = contentLength ? parseInt(contentLength, 10) : model.size;

    // Read response body with progress
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Failed to get response reader');
    }

    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      chunks.push(value);
      received += value.length;

      // Update progress (reserve last 1% for verification)
      const progress = Math.min(Math.round((received / total) * 99), 99);
      notifyProgress({
        downloaded: received,
        total,
        progress,
        status: 'downloading',
      });
    }

    // Combine chunks into a single blob
    const blob = new Blob(chunks as BlobPart[], { type: 'application/octet-stream' });

    // Verify size
    if (blob.size < model.size * 0.9) {
      throw new Error(
        `Downloaded file too small: ${blob.size} bytes (expected ~${model.size})`
      );
    }

    // Nothing is stored unless it is the pinned file
    console.log('Verifying checksum...');
    notifyProgress({ progress: 99, status: 'verifying' });
    await assertModelChecksum(model, blob);
    console.log('✓ Checksum verified');

    // Store in cache
    console.log('Storing in cache...');
    const cache = await caches.open(CACHE_NAME);
    const cacheResponse = new Response(blob, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Length': blob.size.toString(),
        'X-Model-ID': modelId,
        'X-Model-Version': model.version,
      },
    });
    await cache.put(model.url, cacheResponse);

    // Mark as installed
    markAsInstalled(modelId);

    // Notify completion
    notifyProgress({ progress: 100, status: 'complete' });

    console.log(`✓ Model ${modelId} downloaded: ${(blob.size / 1024 / 1024).toFixed(1)}MB`);
    return true;

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`Download failed for ${modelId}:`, errorMessage);

    notifyProgress({
      status: 'error',
      error: errorMessage,
    });

    return false;
  }
}

/**
 * Delete a model from cache
 *
 * @param modelId - ID of the model to delete
 */
export async function deleteModel(modelId: string): Promise<void> {
  const model = getModel(modelId);
  if (!model) {
    console.error(`Model ${modelId} not found`);
    return;
  }

  try {
    console.log(`Deleting model: ${model.name}`);

    // Remove from cache
    const cache = await caches.open(CACHE_NAME);
    for (const key of cacheKeys(model)) {
      await cache.delete(key);
    }

    // Mark as uninstalled
    markAsUninstalled(modelId);

    console.log(`✓ Model ${modelId} deleted`);
  } catch (error) {
    console.error(`Failed to delete model ${modelId}:`, error);
    throw error;
  }
}

/**
 * Get a cached model file, checked against its checksum. Everything that loads
 * a model goes through this. A file that does not match is deleted.
 *
 * @param modelId - ID of the model to retrieve
 * @returns Blob if cached, null if not
 * @throws ModelChecksumError if the cached file is not the pinned one
 */
export async function getModelBlob(modelId: string): Promise<Blob | null> {
  const model = getModel(modelId);
  if (!model) {
    return null;
  }

  const response = await matchCached(model);
  if (!response) {
    return null;
  }

  const blob = await response.blob();
  try {
    await assertModelChecksum(model, blob);
  } catch (error) {
    if (error instanceof ModelChecksumError) {
      await deleteModel(modelId);
    }
    throw error;
  }
  return blob;
}

/**
 * Get model as ArrayBuffer (for ONNX Runtime, etc.)
 *
 * @param modelId - ID of the model to retrieve
 * @returns ArrayBuffer if found, null otherwise
 */
export async function getModelArrayBuffer(modelId: string): Promise<ArrayBuffer | null> {
  const blob = await getModelBlob(modelId);
  if (!blob) {
    return null;
  }

  return await blob.arrayBuffer();
}

/**
 * Calculate total size of installed models
 *
 * @returns Total size in bytes
 */
export async function getInstalledModelsSize(): Promise<number> {
  const installed = getInstalledModels();
  let totalSize = 0;

  for (const modelId of installed) {
    // Size only: nothing is loaded here, so there is nothing to verify
    const model = getModel(modelId);
    const response = model ? await matchCached(model) : undefined;
    if (response) {
      totalSize += (await response.blob()).size;
    }
  }

  return totalSize;
}

/**
 * Clear all downloaded models
 */
export async function clearAllModels(): Promise<void> {
  try {
    console.log('Clearing all models...');

    // Delete cache
    await caches.delete(CACHE_NAME);

    // Clear installed list
    localStorage.removeItem(INSTALLED_MODELS_KEY);

    console.log('✓ All models cleared');
  } catch (error) {
    console.error('Failed to clear models:', error);
    throw error;
  }
}

/**
 * Download multiple models concurrently
 *
 * @param modelIds - Array of model IDs to download
 * @param onProgress - Optional callback for individual model progress
 * @returns Promise that resolves when all downloads complete
 */
export async function downloadModels(
  modelIds: string[],
  onProgress?: (modelId: string, progress: DownloadProgress) => void
): Promise<{ succeeded: string[]; failed: string[] }> {
  const results = await Promise.allSettled(
    modelIds.map(modelId =>
      downloadModel(modelId, progress => {
        if (onProgress) {
          onProgress(modelId, progress);
        }
      })
    )
  );

  const succeeded: string[] = [];
  const failed: string[] = [];

  results.forEach((result, index) => {
    const modelId = modelIds[index];
    if (result.status === 'fulfilled' && result.value) {
      succeeded.push(modelId);
    } else {
      failed.push(modelId);
    }
  });

  return { succeeded, failed };
}

/**
 * Check if model is cached (without marking as installed)
 */
export async function isModelCached(modelId: string): Promise<boolean> {
  const model = getModel(modelId);
  if (!model) return false;

  try {
    return !!(await matchCached(model));
  } catch (error) {
    return false;
  }
}
