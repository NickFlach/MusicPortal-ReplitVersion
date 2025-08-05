import { apiRequest } from './queryClient';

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
  success: boolean;
  storageKey: string;
  bucketId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  metadata: StorageMetadata;
}

export async function uploadFileToReplit(file: File, metadata: StorageMetadata): Promise<UploadResult> {
  try {
    console.log('Starting Replit Object Storage upload...', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      timestamp: new Date().toISOString()
    });

    if (file.size > MAX_FILE_SIZE) {
      throw new Error(`File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB`);
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', metadata.title);
    formData.append('artist', metadata.artist);

    // Use fetch directly for FormData instead of apiRequest
    const walletAddress = window.ethereum?.selectedAddress;
    const response = await fetch('/api/storage/upload', {
      method: 'POST',
      headers: {
        'x-wallet-address': walletAddress || "",
      },
      body: formData
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `Upload failed with status: ${response.status}`);
    }

    const responseData = await response.json();

    if (!responseData || !responseData.storageKey) {
      throw new Error('Invalid response from Replit Object Storage upload');
    }

    console.log('Replit Object Storage upload successful:', responseData);

    return {
      success: true,
      storageKey: responseData.storageKey,
      bucketId: responseData.bucketId,
      fileName: responseData.fileName,
      fileSize: responseData.fileSize,
      mimeType: responseData.mimeType,
      metadata
    };
  } catch (error) {
    console.error('Replit Object Storage upload error:', error);
    throw error;
  }
}

export async function downloadFileFromReplit(userAddress: string, storageKey: string): Promise<ArrayBuffer> {
  try {
    if (!userAddress || !storageKey) {
      throw new Error('Missing user address or storage key');
    }

    console.log('Fetching file from Replit Object Storage:', { userAddress, storageKey });
    
    const walletAddress = window.ethereum?.selectedAddress;
    
    // Use fetch directly for binary data
    const response = await fetch(`/api/storage/download/${encodeURIComponent(userAddress)}/${encodeURIComponent(storageKey)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/octet-stream',
        'X-Wallet-Address': walletAddress || '',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Replit storage fetch error response:', {
        status: response.status,
        statusText: response.statusText,
        errorText
      });
      throw new Error(`HTTP error! status: ${response.status}, details: ${errorText}`);
    }

    const data = await response.arrayBuffer();
    console.log('Replit Object Storage file retrieved successfully, size:', data.byteLength);
    return data;
  } catch (error) {
    console.error('File retrieval error:', error);
    throw error;
  }
}

export async function listUserFiles(userAddress: string): Promise<any[]> {
  try {
    if (!userAddress) {
      throw new Error('Missing user address');
    }

    const walletAddress = window.ethereum?.selectedAddress;
    
    const response = await fetch(`/api/storage/files/${encodeURIComponent(userAddress)}`, {
      method: 'GET',
      headers: {
        'X-Wallet-Address': walletAddress || '',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to list files: ${response.status} ${errorText}`);
    }

    const data = await response.json();
    return data.files || [];
  } catch (error) {
    console.error('Error listing user files:', error);
    throw error;
  }
}

export async function deleteFileFromReplit(userAddress: string, storageKey: string): Promise<void> {
  try {
    if (!userAddress || !storageKey) {
      throw new Error('Missing user address or storage key');
    }

    const walletAddress = window.ethereum?.selectedAddress;
    
    const response = await fetch(`/api/storage/files/${encodeURIComponent(userAddress)}/${encodeURIComponent(storageKey)}`, {
      method: 'DELETE',
      headers: {
        'X-Wallet-Address': walletAddress || '',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to delete file: ${response.status} ${errorText}`);
    }

    console.log('File deleted successfully from Replit Object Storage');
  } catch (error) {
    console.error('Error deleting file:', error);
    throw error;
  }
}

export async function checkStorageHealth(): Promise<any> {
  try {
    const response = await fetch('/api/storage/health', {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`Storage health check failed: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Storage health check error:', error);
    throw error;
  }
}