/**
 * Cryptographic utilities for model verification
 *
 * Provides SHA256 hash calculation for verifying downloaded models.
 */

/**
 * Calculate SHA256 hash of an ArrayBuffer
 *
 * @param buffer - The data to hash
 * @returns Hex string of the SHA256 hash
 */
export async function sha256(buffer: ArrayBuffer): Promise<string> {
  try {
    // Use Web Crypto API (available in browsers and modern environments)
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);

    // Convert ArrayBuffer to hex string
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    return hashHex;
  } catch (error) {
    console.error('SHA256 calculation failed:', error);
    throw new Error('Failed to calculate checksum');
  }
}

/**
 * Calculate SHA256 hash of a Blob
 *
 * @param blob - The blob to hash
 * @returns Hex string of the SHA256 hash
 */
export async function sha256Blob(blob: Blob): Promise<string> {
  const arrayBuffer = await blob.arrayBuffer();
  return sha256(arrayBuffer);
}

/**
 * Verify a file's checksum against an expected hash
 *
 * @param blob - The file blob to verify
 * @param expectedHash - The expected SHA256 hash (lowercase hex)
 * @returns True if checksums match, false otherwise
 */
export async function verifyChecksum(blob: Blob, expectedHash: string): Promise<boolean> {
  try {
    const actualHash = await sha256Blob(blob);
    const normalizedExpected = expectedHash.toLowerCase();
    const normalizedActual = actualHash.toLowerCase();

    return normalizedExpected === normalizedActual;
  } catch (error) {
    console.error('Checksum verification failed:', error);
    return false;
  }
}

/**
 * Calculate SHA256 in chunks for large files (with progress callback)
 *
 * @param blob - The blob to hash
 * @param onProgress - Optional callback for progress updates (0-100)
 * @returns Hex string of the SHA256 hash
 */
export async function sha256BlobChunked(
  blob: Blob,
  onProgress?: (progress: number) => void
): Promise<string> {
  const chunkSize = 1024 * 1024; // 1MB chunks
  const chunks = Math.ceil(blob.size / chunkSize);

  // We can't use streaming with Web Crypto API directly,
  // so we read the whole file and hash it
  // (For true streaming, would need a JS implementation of SHA256)

  const arrayBuffer = await blob.arrayBuffer();

  if (onProgress) {
    onProgress(50); // Reading complete
  }

  const hash = await sha256(arrayBuffer);

  if (onProgress) {
    onProgress(100); // Hashing complete
  }

  return hash;
}
