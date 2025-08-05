import { Router, Request, Response } from 'express';
import multer from 'multer';
import { replitStorageService } from '../services/replit-storage';
import { db } from '@db';
import { songs, users } from '@db/schema';
import { eq, and } from 'drizzle-orm';

// Define custom request type with multer file
interface MulterRequest extends Request {
  file?: Express.Multer.File;
  files?: { [fieldname: string]: Express.Multer.File[] };
}

const router = Router();

// Configure multer with proper field name and file type validation
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (_req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Check file type
    const validMimeTypes = [
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/ogg',
      'audio/aac',
      'audio/mp4',
      'audio/x-m4a'
    ];
    if (!validMimeTypes.includes(file.mimetype)) {
      cb(new Error('Please select a supported audio file (MP3, WAV, OGG, AAC, M4A).'));
      return;
    }
    cb(null, true);
  }
});

// Health check endpoint
router.get('/health', async (req, res) => {
  try {
    return res.json({
      status: 'healthy',
      message: 'Replit Object Storage service is operational',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Storage health check error:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Storage service health check failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Upload file to Replit Object Storage
router.post('/upload', upload.single('file'), async (req: MulterRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const walletAddress = req.headers['x-wallet-address'] as string;
    if (!walletAddress) {
      return res.status(400).json({ error: 'Wallet address required' });
    }

    console.log('Replit Object Storage upload request:', {
      filename: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      walletAddress
    });

    // Parse metadata from request body
    let metadata: Record<string, string> = {};
    
    if (req.body) {
      if (req.body.title) {
        metadata.title = req.body.title;
      }
      if (req.body.artist) {
        metadata.artist = req.body.artist;
      }
      
      // Try to parse JSON metadata if it exists
      if (req.body.metadata) {
        try {
          const parsedMetadata = JSON.parse(req.body.metadata);
          metadata = { ...metadata, ...parsedMetadata };
        } catch (parseError) {
          console.warn('Failed to parse metadata JSON:', parseError);
        }
      }
    }

    // Ensure we have required metadata
    if (!metadata.title) {
      metadata.title = req.file.originalname.replace(/\.[^/.]+$/, ''); // Remove extension
    }
    if (!metadata.artist) {
      metadata.artist = 'Unknown Artist';
    }

    // Upload to Replit Object Storage
    const uploadResult = await replitStorageService.uploadFile(
      req.file.buffer,
      req.file.originalname,
      {
        title: metadata.title,
        artist: metadata.artist,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        uploadedBy: walletAddress
      }
    );

    console.log('Upload successful:', uploadResult);

    return res.json({
      success: true,
      storageKey: uploadResult.key,
      bucketId: uploadResult.bucketId,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      metadata: uploadResult.metadata
    });

  } catch (error) {
    console.error('Storage upload error:', error);
    
    let errorMessage = 'Upload failed';
    let statusCode = 500;
    
    if (error instanceof Error) {
      errorMessage = error.message;
      if (error.message.includes('too large')) {
        statusCode = 413;
      } else if (error.message.includes('Storage initialization failed')) {
        statusCode = 503;
      }
    }

    return res.status(statusCode).json({ 
      error: errorMessage,
      code: 'STORAGE_UPLOAD_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Download file from Replit Object Storage
router.get('/download/:address/:storageKey(*)', async (req, res) => {
  try {
    const { address, storageKey } = req.params;
    
    if (!address || !storageKey) {
      return res.status(400).json({ error: 'Address and storage key required' });
    }

    console.log('Storage download request:', { address, storageKey });

    // Download file from Replit Object Storage
    const fileData = await replitStorageService.downloadFile(address, storageKey);

    // Set appropriate headers for audio streaming
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Length': fileData.length.toString(),
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600'
    });

    // Send the buffer directly
    return res.send(fileData);

  } catch (error) {
    console.error('Storage download error:', error);
    
    let statusCode = 500;
    if (error instanceof Error && error.message.includes('not found')) {
      statusCode = 404;
    }

    return res.status(statusCode).json({ 
      error: 'Download failed',
      code: 'STORAGE_DOWNLOAD_ERROR',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// List user's files
router.get('/files/:address', async (req, res) => {
  try {
    const { address } = req.params;
    
    if (!address) {
      return res.status(400).json({ error: 'Address required' });
    }

    // Get files from database with storage information
    const userSongs = await db.query.songs.findMany({
      where: eq(songs.uploadedBy, address),
      orderBy: songs.createdAt
    });

    // Filter songs that have storage keys (new storage system)
    const storageSongs = userSongs.filter(song => song.storageKey && song.bucketId);

    return res.json({
      files: storageSongs.map(song => ({
        id: song.id,
        title: song.title,
        artist: song.artist,
        storageKey: song.storageKey,
        bucketId: song.bucketId,
        fileName: song.fileName,
        fileSize: song.fileSize,
        mimeType: song.mimeType,
        createdAt: song.createdAt
      }))
    });

  } catch (error) {
    console.error('Error listing user files:', error);
    return res.status(500).json({ 
      error: 'Failed to list files',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Delete file from storage
router.delete('/files/:address/:storageKey(*)', async (req, res) => {
  try {
    const { address, storageKey } = req.params;
    const walletAddress = req.headers['x-wallet-address'] as string;

    // Verify the user owns this file
    if (address !== walletAddress) {
      return res.status(403).json({ error: 'Unauthorized: Cannot delete files you do not own' });
    }

    console.log('Storage delete request:', { address, storageKey });

    // Delete from Replit Object Storage
    await replitStorageService.deleteFile(address, storageKey);

    // Also remove from database
    await db.delete(songs).where(
      and(
        eq(songs.uploadedBy, address),
        eq(songs.storageKey, storageKey)
      )
    );

    return res.json({ 
      success: true, 
      message: 'File deleted successfully' 
    });

  } catch (error) {
    console.error('Storage delete error:', error);
    return res.status(500).json({ 
      error: 'Delete failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Check if file exists
router.head('/files/:address/:storageKey(*)', async (req, res) => {
  try {
    const { address, storageKey } = req.params;
    
    const exists = await replitStorageService.fileExists(address, storageKey);
    
    if (exists) {
      return res.status(200).end();
    } else {
      return res.status(404).end();
    }
  } catch (error) {
    console.error('Error checking file existence:', error);
    return res.status(500).end();
  }
});

// Error handling middleware
router.use((err: Error, req: Request, res: Response, next: Function) => {
  console.error('Storage router error:', err);
  res.status(500).json({
    error: 'Storage service error',
    details: err.message
  });
});

export default router;