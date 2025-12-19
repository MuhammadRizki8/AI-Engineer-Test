export type RecentItem = {
  filename: string;
  chunkCount: number;
  at: string;
  docId?: string;
  storedPath?: string;
  size?: number;
  mime?: string;
  previewText?: string;
};

export type UploadDialogProps = {
  onIngestSuccess?: (result: { chunkCount: number; text?: string }) => void;
  maxSizeMB?: number;
};
