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

// Known file extensions - comprehensive list for Android devices
// If a name ends with one of these, it's a file regardless of what the API says
const KNOWN_FILE_EXTENSIONS = new Set([
  // Documents
  'pdf', 'doc', 'docx', 'txt', 'rtf', 'odt', 'xls', 'xlsx', 'csv', 'ppt', 'pptx',
  'pages', 'numbers', 'key', 'epub', 'mobi', 'azw', 'azw3', 'djvu', 'fb2',
  // Images
  'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'svg', 'ico', 'heic', 'heif',
  'tiff', 'tif', 'raw', 'cr2', 'nef', 'arw', 'dng', 'psd', 'ai', 'avif', 'jfif',
  // Video
  'mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv', 'webm', '3gp', 'm4v', 'mpg', 'mpeg',
  'ts', 'vob', 'ogv', 'rm', 'rmvb', 'asf',
  // Audio
  'mp3', 'wav', 'flac', 'aac', 'ogg', 'wma', 'm4a', 'opus', 'mid', 'midi',
  'amr', 'ape', 'aiff', 'ac3', 'dts',
  // Archives
  'zip', 'rar', '7z', 'tar', 'gz', 'bz2', 'xz', 'lz', 'zst', 'cab', 'iso', 'dmg',
  // Code & Config
  'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'kt', 'c', 'cpp', 'h', 'hpp', 'cs',
  'rb', 'go', 'rs', 'swift', 'php', 'pl', 'sh', 'bash', 'bat', 'cmd', 'ps1',
  'html', 'htm', 'css', 'scss', 'less', 'json', 'xml', 'yaml', 'yml', 'toml',
  'ini', 'cfg', 'conf', 'properties', 'env', 'lock', 'gradle', 'pro',
  // Database
  'db', 'sqlite', 'sqlite3', 'sql', 'mdb',
  // Fonts
  'ttf', 'otf', 'woff', 'woff2', 'eot',
  // Android specific
  'apk', 'aab', 'dex', 'jar',
  // Binary & Data
  'bin', 'dat', 'bak', 'tmp', 'log', 'gguf', 'onnx', 'wasm', 'so',
  // Misc
  'md', 'markdown', 'rst', 'tex', 'bib', 'srt', 'ass', 'vtt', 'ics', 'vcf',
  'torrent', 'nfo', 'cue',
]);

/**
 * Check if a filename has a known file extension.
 * Used to reliably detect files on Android where readdir() type is unreliable.
 */
function hasKnownFileExtension(name: string): boolean {
  const lastDot = name.lastIndexOf('.');
  if (lastDot <= 0) return false; // No dot, or starts with dot (hidden dir like .thumbnails)
  const ext = name.substring(lastDot + 1).toLowerCase();
  return KNOWN_FILE_EXTENSIONS.has(ext);
}

/**
 * Determine if an entry is a directory using multi-signal detection.
 *
 * Android's Capacitor readdir() sometimes returns type='directory' for ALL entries
 * (files and folders alike). We use three signals to correctly classify:
 *  1. Known file extension → definitely a file
 *  2. API type === 'file' → trust it (file)
 *  3. No extension + type 'directory' → verify with readdir() probe
 */
async function isEntryDirectory(
  entryName: string,
  entryType: string,
  fullPath: string,
  directory: Directory,
): Promise<boolean> {
  // Signal 1: Known file extension = definitely a file
  if (hasKnownFileExtension(entryName)) {
    return false;
  }

  // Signal 2: Trust the API when it explicitly says 'file'
  if (entryType === 'file') {
    return false;
  }

  // Signal 3: No known extension and API says 'directory' - verify with readdir probe
  // If readdir succeeds, it's a directory. If it throws, it's a file without extension.
  try {
    await Filesystem.readdir({ path: fullPath, directory });
    return true;
  } catch {
    return false;
  }
}

/**
 * Scan a directory and return file tree.
 *
 * Uses multi-signal detection (extension check + API type + readdir probe)
 * because Capacitor's readdir() on Android can misreport all entries as directories.
 */
export async function scanDirectory(
  path: string = '',
  directory: Directory = Directory.ExternalStorage,
  onProgress?: (current: number, total: number) => void
): Promise<FileNode[]> {
  try {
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
        // Multi-signal directory detection (handles Android readdir bug)
        const isDirectory = await isEntryDirectory(
          entry.name,
          entry.type,
          fullPath,
          directory,
        );

        const fileNode: FileNode = {
          id: generateId(),
          name: entry.name,
          path: fullPath,
          type: isDirectory ? 'folder' : 'file',
          size: entry.size || 0,
          modifiedAt: new Date(entry.mtime || Date.now()),
          createdAt: new Date(entry.ctime || entry.mtime || Date.now()),
          isExpanded: false,
        };

        if (!isDirectory) {
          // File: detect type from extension
          fileNode.fileType = getFileType(entry.name);
          fileNode.extension = entry.name.includes('.')
            ? entry.name.split('.').pop()
            : undefined;
        } else {
          // Folder: recurse (with depth limit)
          const depth = path.split('/').filter(Boolean).length;
          if (depth < 5) {
            try {
              fileNode.children = await scanDirectory(fullPath, directory);
            } catch (err) {
              console.warn(`Cannot scan subdirectory: ${fullPath}`, err);
              fileNode.children = [];
            }
          } else {
            fileNode.children = [];
          }
        }

        files.push(fileNode);
      } catch (err) {
        console.warn(`Cannot process entry: ${fullPath}`, err);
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

  console.log('[FileScanner] Starting scan of common directories...');

  const directories = [
    { name: 'Download', path: 'Download' },
    { name: 'Documents', path: 'Documents' },
    { name: 'Pictures', path: 'Pictures' },
    { name: 'DCIM', path: 'DCIM' },
    { name: 'Music', path: 'Music' },
    { name: 'Movies', path: 'Movies' },
  ];

  const allFiles: FileNode[] = [];
  let readable = 0;

  for (let i = 0; i < directories.length; i++) {
    const dir = directories[i];

    try {
      console.log(`[FileScanner] Scanning ${dir.name}...`);
      onProgress?.(i + 1, directories.length);

      const files = await scanDirectory(dir.path, Directory.ExternalStorage);
      readable++;
      console.log(`[FileScanner] ${dir.name}: Found ${files.length} top-level items`);

      // Count actual files recursively
      const countFiles = (nodes: FileNode[]): { files: number; folders: number } => {
        let f = 0;
        let d = 0;
        for (const node of nodes) {
          if (node.type === 'folder') {
            d++;
            if (node.children) {
              const childCounts = countFiles(node.children);
              f += childCounts.files;
              d += childCounts.folders;
            }
          } else {
            f++;
          }
        }
        return { files: f, folders: d };
      };

      const counts = countFiles(files);
      console.log(`[FileScanner] ${dir.name}: ${counts.files} files, ${counts.folders} folders`);

      if (files.length > 0) {
        // Wrap in a top-level folder
        const folderNode: FileNode = {
          id: generateId(),
          name: dir.name,
          path: `/${dir.name}`,
          type: 'folder',
          size: calculateTotalSize(files),
          modifiedAt: new Date(),
          createdAt: new Date(),
          children: files,
          isExpanded: false,
        };

        allFiles.push(folderNode);
      }
    } catch (err) {
      console.error(`[FileScanner] Cannot scan directory: ${dir.name}`, err);
      // Continue with next directory
    }
  }

  // One missing folder is normal; not being able to read any of them is not.
  if (readable === 0) {
    throw new Error('None of the folders could be read');
  }

  console.log(`[FileScanner] Scan complete. Found ${allFiles.length} top-level directories`);
  return allFiles;
}

/**
 * Calculate total size recursively
 */
function calculateTotalSize(nodes: FileNode[]): number {
  let total = 0;
  for (const node of nodes) {
    if (node.type === 'file') {
      total += node.size;
    } else if (node.children) {
      total += calculateTotalSize(node.children);
    }
  }
  return total;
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
