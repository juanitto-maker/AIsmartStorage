/**
 * Model Registry
 *
 * Central catalog of all AI models available for download.
 * Each model has metadata including URL, size, format, and requirements.
 */

export type ModelFormat = 'onnx' | 'gguf' | 'wasm' | 'ort' | 'tflite';
export type ModelCategory = 'text' | 'vision' | 'audio' | 'ocr';

export interface ModelInfo {
  id: string;
  name: string;
  description: string;
  size: number; // bytes
  sizeHuman: string; // "92 MB"
  format: ModelFormat;
  category: ModelCategory;
  features: string[];
  warnings?: string[];
  requirements: {
    minRamMB: number;
    minStorageMB: number;
  };
  url: string;
  sha256?: string; // Optional checksum for verification
  version: string;
}

// Model URLs from provided sources
const R2_BASE_URL = 'https://pub-4760562b36954c64956ce33b8cedc7df.r2.dev';

/**
 * Model Registry - All available AI models
 */
export const MODEL_REGISTRY: Record<string, ModelInfo> = {
  // Text Model - SmolLM2 (GGUF format for mobile with wllama)
  'smollm2-135m': {
    id: 'smollm2-135m',
    name: 'SmolLM2-135M',
    description: 'AI chat assistant for natural language file organization',
    size: 96468992, // 92MB (GGUF Q4_K_M quantized)
    sizeHuman: '92 MB',
    format: 'gguf',
    category: 'text',
    features: [
      'Natural language commands',
      'Smart file organization',
      'Intent understanding',
      'Chat assistant'
    ],
    requirements: {
      minRamMB: 512,
      minStorageMB: 100,
    },
    url: 'https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF/resolve/main/SmolLM2-135M-Instruct-Q4_K_M.gguf',
    version: '1.0.0',
  },

  // Vision Model - CLIP (ONNX format)
  'clip-vision': {
    id: 'clip-vision',
    name: 'CLIP Vision',
    description: 'Understand image content for smart photo organization',
    size: 88080384, // 84MB (estimated)
    sizeHuman: '84 MB',
    format: 'onnx',
    category: 'vision',
    features: [
      'Semantic photo search',
      'Auto-categorize images',
      'Find similar photos',
      'Content understanding'
    ],
    warnings: ['May drain battery during processing'],
    requirements: {
      minRamMB: 1024,
      minStorageMB: 100,
    },
    url: 'https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/main/onnx/vision_model.onnx',
    version: '1.0.0',
  },

  // Audio Model - Whisper (from R2)
  'whisper-tiny': {
    id: 'whisper-tiny',
    name: 'Whisper Tiny',
    description: 'Transcribe voice memos and audio files',
    size: 78643200, // 75MB
    sizeHuman: '75 MB',
    format: 'onnx',
    category: 'audio',
    features: [
      'Audio transcription',
      'Search voice memos',
      'Podcast indexing',
      'Multi-language support'
    ],
    warnings: [
      'Slow on mobile (~1x realtime)',
      'Battery intensive'
    ],
    requirements: {
      minRamMB: 1536,
      minStorageMB: 85,
    },
    url: `${R2_BASE_URL}/whisper-tiny.onnx`,
    version: '1.0.0',
  },

  // OCR Model - Tesseract (from R2)
  'tesseract-eng': {
    id: 'tesseract-eng',
    name: 'Tesseract OCR',
    description: 'Extract text from images and scanned documents',
    size: 31457280, // 30MB
    sizeHuman: '30 MB',
    format: 'wasm',
    category: 'ocr',
    features: [
      'Text extraction from images',
      'Search scanned documents',
      'Screenshot text recognition',
      'English language support'
    ],
    requirements: {
      minRamMB: 768,
      minStorageMB: 35,
    },
    url: `${R2_BASE_URL}/tesseract-eng.traineddata`,
    version: '1.0.0',
  },
};

/**
 * Get all available models
 */
export function getAllModels(): ModelInfo[] {
  return Object.values(MODEL_REGISTRY);
}

/**
 * Get model by ID
 */
export function getModel(id: string): ModelInfo | undefined {
  return MODEL_REGISTRY[id];
}

/**
 * Get models by category
 */
export function getModelsByCategory(category: ModelCategory): ModelInfo[] {
  return getAllModels().filter(m => m.category === category);
}

/**
 * Get recommended models based on use case
 */
export function getRecommendedModels(useCase: 'basic' | 'photos' | 'audio' | 'documents'): ModelInfo[] {
  switch (useCase) {
    case 'basic':
      return [getModel('smollm2-135m')!].filter(Boolean);
    case 'photos':
      return [getModel('smollm2-135m')!, getModel('clip-vision')!].filter(Boolean);
    case 'audio':
      return [getModel('smollm2-135m')!, getModel('whisper-tiny')!].filter(Boolean);
    case 'documents':
      return [getModel('smollm2-135m')!, getModel('tesseract-eng')!].filter(Boolean);
    default:
      return [];
  }
}

/**
 * Calculate total size for multiple models
 */
export function calculateTotalSize(modelIds: string[]): number {
  return modelIds.reduce((total, id) => {
    const model = getModel(id);
    return total + (model?.size || 0);
  }, 0);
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
