/**
 * System Capabilities Detection
 *
 * Detects device capabilities including RAM, storage, network type, and platform.
 * Used to recommend appropriate AI models and warn about resource constraints.
 */

import type { ModelInfo } from './modelRegistry';

export interface SystemCapabilities {
  platform: 'android' | 'ios' | 'web' | 'unknown';
  estimatedRamMB: number;
  availableStorageMB: number;
  cpuCores: number;
  canUseWebGL: boolean;
  canUseWasm: boolean;
  networkType: 'wifi' | '4g' | '3g' | '2g' | 'unknown';
  isOnline: boolean;
}

/**
 * Detect system capabilities
 */
export async function detectCapabilities(): Promise<SystemCapabilities> {
  const platform = detectPlatform();
  const estimatedRamMB = detectRAM();
  const availableStorageMB = await detectStorage();
  const cpuCores = navigator.hardwareConcurrency || 4;
  const canUseWebGL = detectWebGL();
  const canUseWasm = detectWasm();
  const networkType = detectNetworkType();
  const isOnline = navigator.onLine;

  return {
    platform,
    estimatedRamMB,
    availableStorageMB,
    cpuCores,
    canUseWebGL,
    canUseWasm,
    networkType,
    isOnline,
  };
}

/**
 * Detect platform (Android, iOS, Web)
 */
function detectPlatform(): SystemCapabilities['platform'] {
  const userAgent = navigator.userAgent.toLowerCase();

  if (userAgent.includes('android')) {
    return 'android';
  } else if (/iphone|ipad|ipod/.test(userAgent)) {
    return 'ios';
  } else if (userAgent.includes('mobile')) {
    // Generic mobile (could be Android or iOS)
    return 'android'; // Default to Android for mobile
  }

  return 'web';
}

/**
 * Estimate RAM size (in MB)
 *
 * Uses Device Memory API if available, otherwise estimates based on platform.
 */
function detectRAM(): number {
  // Try Device Memory API (Chrome, Edge)
  if ('deviceMemory' in navigator) {
    const deviceMemory = (navigator as any).deviceMemory;
    if (typeof deviceMemory === 'number') {
      return deviceMemory * 1024; // GB to MB
    }
  }

  // Estimate based on platform
  const platform = detectPlatform();
  if (platform === 'android' || platform === 'ios') {
    // Mobile devices typically have 2-8GB
    // Conservative estimate: 2GB
    return 2048;
  }

  // Desktop browsers - assume 4GB minimum
  return 4096;
}

/**
 * Detect available storage (in MB)
 *
 * Uses Storage Estimate API if available.
 */
async function detectStorage(): Promise<number> {
  try {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      const quota = estimate.quota || 0;
      const usage = estimate.usage || 0;
      const available = quota - usage;
      return Math.floor(available / (1024 * 1024)); // Bytes to MB
    }
  } catch (error) {
    console.warn('Storage estimation failed:', error);
  }

  // Default: assume 1GB available
  return 1024;
}

/**
 * Detect WebGL support (for GPU-accelerated inference)
 */
function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('webgl2');
    return !!gl;
  } catch (error) {
    return false;
  }
}

/**
 * Detect WebAssembly support
 */
function detectWasm(): boolean {
  return typeof WebAssembly !== 'undefined';
}

/**
 * Detect network connection type
 */
function detectNetworkType(): SystemCapabilities['networkType'] {
  try {
    const connection = (navigator as any).connection ||
                      (navigator as any).mozConnection ||
                      (navigator as any).webkitConnection;

    if (connection && connection.effectiveType) {
      const type = connection.effectiveType;

      // Map to simplified types
      if (type === '4g') return '4g';
      if (type === '3g') return '3g';
      if (type === '2g' || type === 'slow-2g') return '2g';
      if (type === 'wifi') return 'wifi';
    }
  } catch (error) {
    console.warn('Network detection failed:', error);
  }

  return 'unknown';
}

/**
 * Check if system can run a specific model
 */
export function canRunModel(
  model: ModelInfo,
  capabilities: SystemCapabilities
): {
  canRun: boolean;
  reason?: string;
  warnings?: string[];
} {
  const warnings: string[] = [];

  // Check RAM
  if (model.requirements.minRamMB > capabilities.estimatedRamMB) {
    return {
      canRun: false,
      reason: `Requires ${model.requirements.minRamMB}MB RAM, estimated ${capabilities.estimatedRamMB}MB available`,
    };
  }

  // Check storage
  if (model.requirements.minStorageMB > capabilities.availableStorageMB) {
    return {
      canRun: false,
      reason: `Requires ${model.requirements.minStorageMB}MB storage, ${capabilities.availableStorageMB}MB available`,
    };
  }

  // Check WASM support
  if (model.format === 'wasm' && !capabilities.canUseWasm) {
    return {
      canRun: false,
      reason: 'WebAssembly not supported on this device',
    };
  }

  // Warnings (non-blocking)
  if (capabilities.platform === 'android' || capabilities.platform === 'ios') {
    if (model.size > 50 * 1024 * 1024 && capabilities.networkType !== 'wifi') {
      warnings.push('Large download - WiFi recommended');
    }

    if (model.category === 'audio' || model.category === 'vision') {
      warnings.push('Battery intensive on mobile');
    }
  }

  if (model.warnings) {
    warnings.push(...model.warnings);
  }

  return {
    canRun: true,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Get recommended models based on system capabilities
 */
export function getRecommendedModelsForSystem(
  capabilities: SystemCapabilities,
  allModels: ModelInfo[]
): ModelInfo[] {
  return allModels.filter(model => {
    const check = canRunModel(model, capabilities);
    return check.canRun;
  });
}

/**
 * Format bytes to human-readable string
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Check if device is on WiFi (recommended for large downloads)
 */
export function isOnWiFi(capabilities: SystemCapabilities): boolean {
  return capabilities.networkType === 'wifi';
}

/**
 * Check if device has enough resources for AI features
 */
export function hasMinimumResources(capabilities: SystemCapabilities): boolean {
  return (
    capabilities.estimatedRamMB >= 512 &&
    capabilities.availableStorageMB >= 100 &&
    capabilities.canUseWasm
  );
}
