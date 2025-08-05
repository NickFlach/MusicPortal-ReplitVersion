import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAccount } from 'wagmi';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Upload, Download, Loader2, File, Cloud, HardDrive } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { uploadFile, getFileBuffer } from "@/lib/storage";
import { uploadFileToReplit, downloadFileFromReplit } from "@/lib/replit-storage";
import { useIntl } from 'react-intl';
import { EditSongDialog } from "./EditSongDialog";
import { apiRequest } from "@/lib/queryClient";

interface UploadedFile {
  id: string;
  hash?: string;
  storageKey?: string;
  bucketId?: string;
  name: string;
  title: string;
  artist: string;
  size: number;
  type: string;
  uploadedAt: string;
  storageType: 'ipfs' | 'replit';
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
}

export function UnifiedStorage() {
  const [uploadLoading, setUploadLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [storageType, setStorageType] = useState<'ipfs' | 'replit'>('replit');
  const { address } = useAccount();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const intl = useIntl();

  // Query for listing files (unified from both storage systems)
  const { data: uploadedFiles = [], isLoading } = useQuery<UploadedFile[]>({
    queryKey: ["/api/songs/library"],
    enabled: !!address,
  });

  // Handle initial file selection
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !address) {
      toast({
        title: "Error",
        description: "Please select a valid audio file and connect your wallet",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setDialogOpen(true);
  };

  // Handle the actual file upload after metadata input
  const handleFileUpload = async (metadata: { title: string; artist: string }) => {
    if (!selectedFile || !address) return;

    try {
      setUploadLoading(true);
      console.log('Starting file upload with:', {
        name: selectedFile.name,
        size: `${(selectedFile.size / (1024 * 1024)).toFixed(2)}MB`,
        type: selectedFile.type,
        storageType,
        address: address
      });

      let uploadResult;
      
      if (storageType === 'replit') {
        // Upload to Replit Object Storage
        uploadResult = await uploadFileToReplit(selectedFile, {
          title: metadata.title,
          artist: metadata.artist,
          fileSize: selectedFile.size,
          mimeType: selectedFile.type,
          uploadedBy: address,
        });

        // Register the uploaded file in our database
        await apiRequest('POST', '/api/music', {
          body: {
            title: metadata.title,
            artist: metadata.artist,
            storageKey: uploadResult.storageKey,
            bucketId: uploadResult.bucketId,
            fileName: uploadResult.fileName,
            fileSize: uploadResult.fileSize,
            mimeType: uploadResult.mimeType,
          }
        });
      } else {
        // Upload to IPFS
        const ipfsResult = await uploadFile(selectedFile, {
          title: metadata.title,
          artist: metadata.artist,
          fileSize: selectedFile.size,
          mimeType: selectedFile.type,
          uploadedBy: address,
        });

        // Register the uploaded file in our database
        await apiRequest('POST', '/api/music', {
          body: {
            title: metadata.title,
            artist: metadata.artist,
            ipfsHash: ipfsResult.hash,
          }
        });

        uploadResult = ipfsResult;
      }

      console.log('Upload completed successfully:', uploadResult);

      queryClient.invalidateQueries({ queryKey: ["/api/songs/library"] });
      toast({
        title: "Success",
        description: `Your file has been uploaded to ${storageType === 'replit' ? 'Replit Object Storage' : 'IPFS'}`,
      });

      // Reset state
      setSelectedFile(null);
      setDialogOpen(false);
    } catch (error) {
      console.error('Upload error details:', error);

      // Handle specific error types
      let errorMessage = error instanceof Error ? error.message : "An unknown error occurred";

      // Check for timeout or network errors
      if (error instanceof Error) {
        if (errorMessage.includes('timeout')) {
          errorMessage = 'Upload timed out. Please try again with a smaller file.';
        } else if (errorMessage.includes('network')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        } else if (errorMessage.includes('too large')) {
          errorMessage = 'File is too large. Please select a smaller file.';
        }
      }

      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setUploadLoading(false);
    }
  };

  // Download file from either storage system
  const handleDownload = async (file: UploadedFile) => {
    try {
      let fileData: ArrayBuffer;
      
      if (file.storageType === 'replit' && file.storageKey) {
        fileData = await downloadFileFromReplit(address!, file.storageKey);
      } else if (file.hash) {
        fileData = await getFileBuffer(file.hash);
      } else {
        throw new Error('No valid storage reference found');
      }

      // Create blob and download
      const blob = new Blob([fileData], { type: file.type || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.fileName || file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "Download Complete",
        description: `Downloaded ${file.name} successfully`,
      });
    } catch (error) {
      console.error('Download error:', error);
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "Failed to download file",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Music Storage</h3>
        <div className="flex items-center space-x-2">
          <Label htmlFor="storage-type">Storage:</Label>
          <Select value={storageType} onValueChange={(value) => setStorageType(value as 'ipfs' | 'replit')}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="replit">
                <div className="flex items-center space-x-2">
                  <Cloud className="h-4 w-4" />
                  <span>Replit Storage</span>
                </div>
              </SelectItem>
              <SelectItem value="ipfs">
                <div className="flex items-center space-x-2">
                  <HardDrive className="h-4 w-4" />
                  <span>IPFS</span>
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Upload Section */}
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
        <input
          id="file-upload"
          type="file"
          accept="audio/*"
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploadLoading}
        />
        <label htmlFor="file-upload">
          <Button variant="outline" asChild disabled={uploadLoading}>
            <span>
              {uploadLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Select Audio File
                </>
              )}
            </span>
          </Button>
        </label>
        <p className="text-sm text-gray-500 mt-2">
          Upload to {storageType === 'replit' ? 'Replit Object Storage' : 'IPFS'} • Max 50MB
        </p>
      </div>

      {/* Files List */}
      <div>
        <h4 className="font-medium mb-2">Your Uploaded Files</h4>
        {isLoading ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : uploadedFiles.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No files uploaded yet</p>
        ) : (
          <div className="space-y-2">
            {uploadedFiles.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  {file.storageType === 'replit' ? (
                    <Cloud className="h-5 w-5 text-blue-500" />
                  ) : (
                    <HardDrive className="h-5 w-5 text-green-500" />
                  )}
                  <div>
                    <p className="font-medium">{file.title}</p>
                    <p className="text-sm text-gray-500">
                      {file.artist} • {(file.fileSize || file.size / (1024 * 1024)).toFixed(2)} MB • {file.storageType.toUpperCase()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(file)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <EditSongDialog song={file} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Audio File</DialogTitle>
          </DialogHeader>
          <UploadForm
            file={selectedFile}
            onUpload={handleFileUpload}
            storageType={storageType}
            loading={uploadLoading}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface UploadFormProps {
  file: File | null;
  onUpload: (metadata: { title: string; artist: string }) => void;
  storageType: 'ipfs' | 'replit';
  loading: boolean;
}

function UploadForm({ file, onUpload, storageType, loading }: UploadFormProps) {
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    onUpload({
      title: title.trim(),
      artist: artist.trim() || "Unknown Artist"
    });
  };

  if (!file) return null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="file-info">File</Label>
        <div className="p-2 bg-gray-50 rounded border text-sm">
          <div className="flex items-center space-x-2">
            <File className="h-4 w-4" />
            <span>{file.name}</span>
          </div>
          <div className="text-gray-500 mt-1">
            {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type} • {storageType.toUpperCase()}
          </div>
        </div>
      </div>
      
      <div>
        <Label htmlFor="title">Title *</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Enter song title"
          required
        />
      </div>
      
      <div>
        <Label htmlFor="artist">Artist</Label>
        <Input
          id="artist"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          placeholder="Enter artist name"
        />
      </div>
      
      <Button type="submit" disabled={!title.trim() || loading} className="w-full">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            Uploading to {storageType === 'replit' ? 'Replit Storage' : 'IPFS'}...
          </>
        ) : (
          <>
            <Upload className="h-4 w-4 mr-2" />
            Upload to {storageType === 'replit' ? 'Replit Storage' : 'IPFS'}
          </>
        )}
      </Button>
    </form>
  );
}