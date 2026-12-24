/**
 * Central export for AI model management libraries
 */

// Model Registry
export {
  getAllModels,
  getModel,
  getModelsByCategory,
  getRecommendedModels,
  calculateTotalSize,
  formatBytes,
  MODEL_REGISTRY,
  type ModelInfo,
  type ModelFormat,
  type ModelCategory,
} from './modelRegistry';

// Model Downloader
export {
  downloadModel,
  downloadModels,
  deleteModel,
  getModelBlob,
  getModelArrayBuffer,
  getInstalledModels,
  getInstalledModelsSize,
  isModelInstalled,
  isModelCached,
  clearAllModels,
  assertModelChecksum,
  ModelChecksumError,
  type DownloadProgress,
  type DownloadCallback,
} from './modelDownloader';

// System Capabilities
export {
  detectCapabilities,
  canRunModel,
  getRecommendedModelsForSystem,
  isOnWiFi,
  hasMinimumResources,
  type SystemCapabilities,
} from './systemCapabilities';

// Cryptographic Utilities
export {
  sha256,
  sha256Blob,
  sha256BlobChunked,
  verifyChecksum,
} from './crypto';

// Feature Gates
export {
  checkFeature,
  hasCoreFeatures,
  getAvailableFeatures,
  getUnavailableFeatures,
  promptDownloadModels,
  getFeatureName,
  getFeatureDescription,
  type FeatureAvailability,
} from './features';
