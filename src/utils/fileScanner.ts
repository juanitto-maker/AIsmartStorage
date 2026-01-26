// ============================================================================
// File Scanner - Real file system access using Capacitor
// ============================================================================

import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import type { FileNode } from '../types';
import { getFileType } from './fileTypes';
import { generateId } from './helpers';

/**
 * Check if running on native platform (Android/iOS)
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Request storage permissions on Android
 */
export async function requestStoragePermissions(): Promise<boolean> {
  if (!isNativePlatform()) {
    return true; // Web doesn't need permissions
  }

  try {
    // Check current permission status
    const checkResult = await Filesystem.checkPermissions();

    if (checkResult.publicStorage === 'granted') {
      return true;
    }

    // Request permissions if not granted
    const requestResult = await Filesystem.requestPermissions();
    return requestResult.publicStorage === 'granted';
  } catch (error) {
    console.error('Error requesting storage permissions:', error);
    return false;
  }
}

/**
 * Scan a directory and return file tree
 */
export async function scanDirectory(
  path: string = '',
  directory: Directory = Directory.ExternalStorage,
  onProgress?: (current: number, total: number) => void
): Promise<FileNode[]> {
  try {
    // Read directory contents
    const result = await Filesystem.readdir({
      path,
      directory,
    });

    const files: FileNode[] = [];
    let processed = 0;

    for (const entry of result.files) {
      processed++;
      onProgress?.(processed, result.files.length);

      const fullPath = path ? `${path}/${entry.name}` : entry.name;

      try {
        // Get file stats
        const stat = await Filesystem.stat({
          path: fullPath,
          directory,
        });

        const isDirectory = stat.type === 'directory';
        const modifiedAt = new Date(stat.mtime || Date.now());
        const createdAt = new Date(stat.ctime || stat.mtime || Date.now());

        const fileNode: FileNode = {
          id: generateId(),
          name: entry.name,
          path: fullPath,
          type: isDirectory ? 'folder' : 'file',
          size: stat.size || 0,
          modifiedAt,
          createdAt,
          isExpanded: false,
        };

        // Add file type for files
        if (!isDirectory) {
          fileNode.fileType = getFileType(entry.name);
          fileNode.extension = entry.name.includes('.')
            ? entry.name.split('.').pop()
            : undefined;
        } else {
          // Recursively scan subdirectories (limit depth to avoid performance issues)
          const depth = path.split('/').filter(Boolean).length;
          if (depth < 3) {
            try {
              fileNode.children = await scanDirectory(fullPath, directory);
            } catch (err) {
              // Permission denied or other error - skip subdirectory
              console.warn(`Cannot scan subdirectory: ${fullPath}`, err);
              fileNode.children = [];
            }
          } else {
            fileNode.children = [];
          }
        }

        files.push(fileNode);
      } catch (err) {
        // Skip files we can't access
        console.warn(`Cannot access file: ${fullPath}`, err);
      }
    }

    return files;
  } catch (error) {
    console.error('Error scanning directory:', error);
    throw error;
  }
}

/**
 * Scan common Android directories
 */
export async function scanCommonDirectories(
  onProgress?: (current: number, total: number) => void
): Promise<FileNode[]> {
  if (!isNativePlatform()) {
    throw new Error('File scanning only available on native platforms');
  }

  const directories = [
    { name: 'Download', path: 'Download' },
    { name: 'Documents', path: 'Documents' },
    { name: 'Pictures', path: 'Pictures' },
    { name: 'DCIM', path: 'DCIM' },
    { name: 'Music', path: 'Music' },
    { name: 'Movies', path: 'Movies' },
  ];

  const allFiles: FileNode[] = [];
  let totalProcessed = 0;

  for (let i = 0; i < directories.length; i++) {
    const dir = directories[i];

    try {
      onProgress?.(i + 1, directories.length);

      const files = await scanDirectory(dir.path, Directory.ExternalStorage);

      if (files.length > 0) {
        // Wrap in a top-level folder
        const folderNode: FileNode = {
          id: generateId(),
          name: dir.name,
          path: `/${dir.name}`,
          type: 'folder',
          size: files.reduce((sum, f) => sum + f.size, 0),
          modifiedAt: new Date(),
          createdAt: new Date(),
          children: files,
          isExpanded: false,
        };

        allFiles.push(folderNode);
      }
    } catch (err) {
      console.warn(`Cannot scan directory: ${dir.name}`, err);
      // Continue with next directory
    }
  }

  return allFiles;
}

/**
 * Get storage info
 */
export async function getStorageInfo(): Promise<{
  available: number;
  total: number;
  used: number;
}> {
  try {
    // On native platforms, try to get storage info
    if (isNativePlatform()) {
      // Note: Capacitor Filesystem doesn't have a built-in method for storage info
      // We'll return estimated values for now
      // TODO: Add native plugin for accurate storage info
      return {
        available: 0,
        total: 0,
        used: 0,
      };
    }

    // On web, use StorageManager API
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      const estimate = await navigator.storage.estimate();
      return {
        available: (estimate.quota || 0) - (estimate.usage || 0),
        total: estimate.quota || 0,
        used: estimate.usage || 0,
      };
    }

    return {
      available: 0,
      total: 0,
      used: 0,
    };
  } catch (error) {
    console.error('Error getting storage info:', error);
    return {
      available: 0,
      total: 0,
      used: 0,
    };
  }
}
