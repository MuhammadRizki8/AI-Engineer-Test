export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

export function assertPdf(file: File) {
  if (file.type !== 'application/pdf') throw new Error('File is not a PDF');
}

export function assertSize(file: File, maxBytes = MAX_FILE_BYTES) {
  if (file.size > maxBytes) throw new Error(`File exceeds ${(maxBytes / (1024 * 1024)).toFixed(0)}MB`);
}
