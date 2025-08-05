import { Client } from '@replit/object-storage';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB limit

interface StorageMetadata {
  title: string;
  artist: string;
  fileSize: number;
  duration?: number;
  mimeType: string;
  uploadedBy: string;
}

interface UploadResult {
  key: string;
  bucketId: string;
  metadata: StorageMetadata;
}

class ReplitStorageService {
  private clients: Map<string, Client> = new Map();

  /**
   * Get or create a storage client for a specific user bucket
   */
  private async getUserClient(userAddress: string): Promise<Client> {
    const bucketId = this.getBucketId(userAddress);
    
    if (this.clients.has(bucketId)) {
      return this.clients.get(bucketId)!;
    }

    try {
      // Initialize client for user's bucket
      const client = new Client(bucketId);
      
      this.clients.set(bucketId, client);
      console.log(`Initialized Replit Object Storage client for bucket: ${bucketId}`);
      
      return client;
    } catch (error) {
      console.error(`Failed to initialize storage client for user ${userAddress}:`, error);
      throw new Error(`Storage initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate a consistent bucket ID for a user
   */
  private getBucketId(userAddress: string): string {
    // Create a user-specific bucket name
    // Remove special characters and convert to lowercase for bucket naming compliance
    const cleanAddress = userAddress.toLowerCase().replace(/[^a-z0-9]/g, '');
    return `music-platform-user-${cleanAddress}`;
  }

  /**
   * Generate a storage key for a file
   */
  private generateStorageKey(fileName: string, metadata: StorageMetadata): string {
    const timestamp = Date.now();
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const cleanTitle = metadata.title.replace(/[^a-zA-Z0-9.-]/g, '_');
    return `music/${timestamp}-${cleanTitle}-${cleanFileName}`;
  }

  /**
   * Upload a file to user's Replit Object Storage bucket
   */
  async uploadFile(
    file: Buffer, 
    fileName: string, 
    metadata: StorageMetadata
  ): Promise<UploadResult> {
    try {
      console.log('Starting Replit Object Storage upload:', {
        fileName,
        fileSize: file.length,
        mimeType: metadata.mimeType,
        uploadedBy: metadata.uploadedBy
      });

      if (file.length > MAX_FILE_SIZE) {
        throw new Error(`File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
      }

      const client = await this.getUserClient(metadata.uploadedBy);
      const bucketId = this.getBucketId(metadata.uploadedBy);
      const storageKey = this.generateStorageKey(fileName, metadata);

      // Upload file to Replit Object Storage
      const uploadResult = await client.uploadFromBytes(storageKey, file);
      
      if (!uploadResult.success) {
        throw new Error(`Upload failed: ${uploadResult.error?.message || 'Unknown error'}`);
      }

      console.log('Replit Object Storage upload successful:', {
        bucketId,
        storageKey,
        fileSize: file.length
      });

      return {
        key: storageKey,
        bucketId,
        metadata
      };
    } catch (error) {
      console.error('Replit Object Storage upload error:', error);
      throw new Error(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Download a file from Replit Object Storage
   */
  async downloadFile(userAddress: string, storageKey: string): Promise<Buffer> {
    try {
      console.log('Downloading file from Replit Object Storage:', {
        userAddress,
        storageKey
      });

      const client = await this.getUserClient(userAddress);
      
      // Check if file exists
      const existsResult = await client.exists(storageKey);
      if (!existsResult.success || !existsResult.result) {
        throw new Error(`File not found: ${storageKey}`);
      }

      // Download file as bytes
      const downloadResult = await client.downloadAsBytes(storageKey);
      
      if (!downloadResult.success) {
        throw new Error(`Download failed: ${downloadResult.error?.message || 'Unknown error'}`);
      }

      const fileData = downloadResult.result[0]; // Get the Buffer from the result array
      
      console.log('Replit Object Storage download successful:', {
        storageKey,
        fileSize: fileData.length
      });

      return fileData;
    } catch (error) {
      console.error('Replit Object Storage download error:', error);
      throw new Error(`Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * List files in a user's bucket
   */
  async listUserFiles(userAddress: string): Promise<string[]> {
    try {
      const client = await this.getUserClient(userAddress);
      const listResult = await client.list({ prefix: 'music/' });
      
      if (!listResult.success) {
        throw new Error(`Failed to list files: ${listResult.error?.message || 'Unknown error'}`);
      }
      
      return listResult.result.map((file: any) => file.key);
    } catch (error) {
      console.error('Error listing user files:', error);
      throw new Error(`Failed to list files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a file from Replit Object Storage
   */
  async deleteFile(userAddress: string, storageKey: string): Promise<void> {
    try {
      console.log('Deleting file from Replit Object Storage:', {
        userAddress,
        storageKey
      });

      const client = await this.getUserClient(userAddress);
      
      // Check if file exists before trying to delete
      const existsResult = await client.exists(storageKey);
      if (!existsResult.success || !existsResult.result) {
        console.warn(`File not found for deletion: ${storageKey}`);
        return;
      }

      const deleteResult = await client.delete(storageKey);
      
      if (!deleteResult.success) {
        throw new Error(`Delete failed: ${deleteResult.error?.message || 'Unknown error'}`);
      }
      
      console.log('File deleted successfully:', storageKey);
    } catch (error) {
      console.error('Error deleting file:', error);
      throw new Error(`Delete failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Check if a file exists in storage
   */
  async fileExists(userAddress: string, storageKey: string): Promise<boolean> {
    try {
      const client = await this.getUserClient(userAddress);
      const existsResult = await client.exists(storageKey);
      return existsResult.success && existsResult.result;
    } catch (error) {
      console.error('Error checking file existence:', error);
      return false;
    }
  }
}

// Export a singleton instance
export const replitStorageService = new ReplitStorageService();
export default replitStorageService;