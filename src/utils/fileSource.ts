// ============================================================================
// Where the file tree comes from: the device, or made-up sample files
// ============================================================================

import type { FileNode } from '../types';

export type FileSource = 'device' | 'demo';

export interface FileLoad {
  files: FileNode[];
  source: FileSource;
  /** Set when the device could not be read. */
  error: string | null;
}

export const SCAN_ERROR_MESSAGE =
  'Your files could not be read. Check the storage permission, then tap refresh.';

/**
 * Sample files are only for builds that cannot read a device (web, desktop).
 * On a device, a failed scan shows nothing and says why: samples must never
 * stand in for the user's own files.
 */
export async function loadFileTree(
  native: boolean,
  scanDevice: () => Promise<FileNode[]>,
  makeSamples: () => FileNode[]
): Promise<FileLoad> {
  if (!native) {
    return { files: makeSamples(), source: 'demo', error: null };
  }

  try {
    return { files: await scanDevice(), source: 'device', error: null };
  } catch (err) {
    console.error('Failed to read the device files:', err);
    return { files: [], source: 'device', error: SCAN_ERROR_MESSAGE };
  }
}
