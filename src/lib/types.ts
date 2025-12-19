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

export type RetrievedSource = {
  content?: string;
  title?: string;
  score?: number;
  rerankScore?: number;
};

export type RetrieveOptions = {
  topK?: number; // final top N after rerank
  prefetchK?: number; // initial Qdrant search size
  minScore?: number; // minimum rerankScore to include
};

// Payload stored with each chunk in Qdrant
export type DocumentChunkPayload = {
  text?: string;
  filename?: string;
  docId?: string;
  chunkIndex?: number;
  ingestedAt?: string;
};

export type ScoredPointLite = {
  id: string | number;
  score?: number;
  payload?: unknown;
};
