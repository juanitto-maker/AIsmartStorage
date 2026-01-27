/**
 * Feature Gates
 *
 * Controls feature availability based on installed AI models.
 * Prevents features from being used without required models.
 */

import { isModelInstalled } from './modelDownloader';

export interface FeatureAvailability {
  available: boolean;
  reason?: string;
  requiredModels: string[];
}

/**
 * Feature definitions with their required models
 */
const FEATURE_REQUIREMENTS: Record<string, string[]> = {
  'ai-chat': ['smollm2-135m'],
  'smart-photos': ['clip-vision'],
  'audio-transcription': ['whisper-tiny'],
  'ocr': ['tesseract-eng'],
  'smart-organization': ['smollm2-135m'], // AI-powered file organization
};

/**
 * Check if a feature is available
 *
 * @param feature - Feature ID to check
 * @returns Availability status with details
 */
export function checkFeature(feature: string): FeatureAvailability {
  const requiredModels = FEATURE_REQUIREMENTS[feature];

  if (!requiredModels) {
    // Feature has no requirements, always available
    return { available: true, requiredModels: [] };
  }

  const missingModels = requiredModels.filter(modelId => !isModelInstalled(modelId));

  if (missingModels.length > 0) {
    const modelNames = missingModels.map(id => {
      // Get friendly name from model ID
      const nameMap: Record<string, string> = {
        'smollm2-135m': 'SmolLM2',
        'clip-vision': 'CLIP Vision',
        'whisper-tiny': 'Whisper Tiny',
        'tesseract-eng': 'Tesseract OCR',
      };
      return nameMap[id] || id;
    });

    return {
      available: false,
      reason: `This feature requires: ${modelNames.join(', ')}`,
      requiredModels,
    };
  }

  return { available: true, requiredModels };
}

/**
 * Check if all core features are available
 *
 * @returns True if all core models are installed
 */
export function hasCoreFeatures(): boolean {
  return isModelInstalled('smollm2-135m');
}

/**
 * Get list of available features
 *
 * @returns Array of available feature IDs
 */
export function getAvailableFeatures(): string[] {
  return Object.keys(FEATURE_REQUIREMENTS).filter(feature => {
    const check = checkFeature(feature);
    return check.available;
  });
}

/**
 * Get list of unavailable features
 *
 * @returns Array of unavailable feature IDs with reasons
 */
export function getUnavailableFeatures(): Array<{
  feature: string;
  reason: string;
  requiredModels: string[];
}> {
  return Object.keys(FEATURE_REQUIREMENTS)
    .map(feature => {
      const check = checkFeature(feature);
      if (!check.available) {
        return {
          feature,
          reason: check.reason || 'Missing required models',
          requiredModels: check.requiredModels,
        };
      }
      return null;
    })
    .filter(Boolean) as Array<{
    feature: string;
    reason: string;
    requiredModels: string[];
  }>;
}

/**
 * Check if a feature requires model downloads and return prompt info.
 * Returns null if no download is needed, or a prompt object if models are missing.
 * Callers should use the returned info to show a proper UI prompt.
 *
 * @param feature - Feature ID that requires models
 * @returns Prompt info if models are needed, null otherwise
 */
export function promptDownloadModels(feature: string): {
  message: string;
  navigateToSettings: () => void;
} | null {
  const check = checkFeature(feature);

  if (check.available) {
    return null; // No prompt needed
  }

  return {
    message: `${check.reason} Would you like to go to Settings and download the required models?`,
    navigateToSettings: () => {
      window.location.hash = '#/settings/modules';
    },
  };
}

/**
 * Get feature-friendly names
 */
export function getFeatureName(featureId: string): string {
  const nameMap: Record<string, string> = {
    'ai-chat': 'AI Chat Assistant',
    'smart-photos': 'Smart Photo Organization',
    'audio-transcription': 'Audio Transcription',
    'ocr': 'OCR Text Extraction',
    'smart-organization': 'AI-Powered Organization',
  };
  return nameMap[featureId] || featureId;
}

/**
 * Get feature descriptions
 */
export function getFeatureDescription(featureId: string): string {
  const descriptionMap: Record<string, string> = {
    'ai-chat': 'Chat with AI to organize files using natural language',
    'smart-photos': 'Automatically categorize and search photos by content',
    'audio-transcription': 'Transcribe voice memos and search audio content',
    'ocr': 'Extract text from images and scanned documents',
    'smart-organization': 'Let AI suggest the best way to organize your files',
  };
  return descriptionMap[featureId] || '';
}
