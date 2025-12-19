import { promises as fs } from 'fs';
import path from 'path';

type IngestEntry = {
  filename: string;
  chunkCount: number;
  at: string; // ISO timestamp
  docId?: string;
  // Optional enriched metadata
  storedPath?: string; // relative path to saved PDF (e.g., data/uploads/<docId>.pdf)
  size?: number; // bytes
  mime?: string;
  previewText?: string; // short preview of extracted text
  pageCount?: number;
  originalName?: string; // if filename is normalized, keep original here
};

const LOG_PATH = path.join(process.cwd(), 'data', 'ingests.json');

async function ensureFile() {
  try {
    await fs.mkdir(path.dirname(LOG_PATH), { recursive: true });
    await fs.access(LOG_PATH);
  } catch {
    await fs.writeFile(LOG_PATH, '[]', 'utf-8');
  }
}

export async function appendIngest(entry: IngestEntry) {
  await ensureFile();
  const raw = await fs.readFile(LOG_PATH, 'utf-8');
  const arr: IngestEntry[] = JSON.parse(raw || '[]');
  arr.unshift(entry);
  // keep last 100 entries
  const trimmed = arr.slice(0, 100);
  await fs.writeFile(LOG_PATH, JSON.stringify(trimmed, null, 2), 'utf-8');
}

export async function getRecentIngests(limit = 10): Promise<IngestEntry[]> {
  await ensureFile();
  const raw = await fs.readFile(LOG_PATH, 'utf-8');
  const arr: IngestEntry[] = JSON.parse(raw || '[]');
  return arr.slice(0, limit);
}

export async function removeIngestByDocId(docId: string) {
  await ensureFile();
  const raw = await fs.readFile(LOG_PATH, 'utf-8');
  const arr: IngestEntry[] = JSON.parse(raw || '[]');
  const next = arr.filter((e) => e.docId !== docId);
  await fs.writeFile(LOG_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return { removed: arr.length - next.length };
}
