'use client';

import { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { UploadCloudIcon, FileIcon, CheckCircle2Icon, AlertTriangleIcon } from 'lucide-react';
import { UploadDialogProps } from '@/lib/types';

export default function UploadDialog({ onIngestSuccess, maxSizeMB = 10 }: UploadDialogProps) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const maxBytes = useMemo(() => maxSizeMB * 1024 * 1024, [maxSizeMB]);

  const validate = useCallback(
    (f: File) => {
      if (f.type !== 'application/pdf') {
        throw new Error('File must be a PDF.');
      }
      if (f.size > maxBytes) {
        throw new Error(`Maximum file size is ${maxSizeMB} MB.`);
      }
    },
    [maxBytes, maxSizeMB]
  );

  const onSelect = useCallback(
    (f: File | null) => {
      setError(null);
      setSuccessMessage(null);
      setProgress(0);
      if (!f) {
        setFile(null);
        return;
      }
      try {
        validate(f);
        setFile(f);
      } catch (e: unknown) {
        setFile(null);
        const message = e instanceof Error ? e.message : 'Invalid file.';
        setError(message);
      }
    },
    [validate]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const f = e.dataTransfer.files?.[0] || null;
      onSelect(f);
    },
    [onSelect]
  );

  const onUpload = useCallback(async () => {
    if (!file) return;
    setIsUploading(true);
    setProgress(10);
    setError(null);
    setSuccessMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      // Simulate progress for UX; fetch itself is atomic
      setProgress(25);
      const res = await fetch('/api/ingests', { method: 'POST', body: form });
      setProgress(60);
      const json = await res.json();
      setProgress(85);
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || 'Failed to upload file.');
      }
      setProgress(100);
      const msg = json.message || 'Document uploaded successfully.';
      setSuccessMessage(msg);
      setToast({ message: msg });
      onIngestSuccess?.({ chunkCount: json.chunkCount, text: json.text });
      // Close the dialog after a short delay for smoother UX
      setTimeout(() => setOpen(false), 300);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'An error occurred during upload.';
      setError(message);
    } finally {
      setIsUploading(false);
    }
  }, [file, onIngestSuccess]);

  const reset = useCallback(() => {
    setFile(null);
    setError(null);
    setSuccessMessage(null);
    setProgress(0);
    inputRef.current?.focus();
  }, []);

  // Auto hide toast after 3 seconds
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          setOpen(v);
          if (!v) reset();
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <UploadCloudIcon className="size-4" /> Upload PDF
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload PDF Document</DialogTitle>
            <DialogDescription>The file will be chunked, embedded, and saved to the knowledge base.</DialogDescription>
          </DialogHeader>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={`border border-dashed rounded-md p-6 text-center transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-muted'}`}
          >
            <div className="flex flex-col items-center gap-2">
              <UploadCloudIcon className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Drag & drop a PDF here or choose a file</p>
              <Input ref={inputRef} type="file" accept="application/pdf" onChange={(e) => onSelect(e.target.files?.[0] || null)} />
              <p className="text-xs text-muted-foreground">Up to {maxSizeMB} MB</p>
            </div>
          </div>

          {file && (
            <div className="flex items-center gap-3 text-sm mt-2">
              <FileIcon className="size-4" />
              <div className="truncate flex-1" title={file.name}>
                {file.name}
              </div>
              <Button variant="ghost" size="sm" onClick={() => onSelect(null)}>
                Replace
              </Button>
            </div>
          )}

          {isUploading && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-xs text-muted-foreground">Uploading and processing the document…</p>
            </div>
          )}

          {successMessage && (
            <div className="flex items-start gap-2 text-sm text-green-600" role="status" aria-live="polite">
              <CheckCircle2Icon className="size-4 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 text-sm text-red-600" role="alert" aria-live="assertive">
              <AlertTriangleIcon className="size-4 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={isUploading}>
              Close
            </Button>
            <Button onClick={onUpload} disabled={!file || isUploading}>
              Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {toast && (
        <div className="fixed top-4 right-4 z-60">
          <div className="bg-green-600 text-white shadow-lg rounded-md px-4 py-2 text-sm flex items-center gap-2">
            <CheckCircle2Icon className="size-4" />
            <span>{toast?.message}</span>
            <button aria-label="Close notification" className="ml-2 opacity-80 hover:opacity-100" onClick={() => setToast(null)}>
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
