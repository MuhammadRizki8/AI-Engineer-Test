import { extractPdfText } from './pdf';
import { splitIntoChunks } from './chunk';
import { embedChunks, COHERE_EMBEDDING_DIM } from './embeddings';
import { ensureCollection, getQdrant, upsertChunks } from './qdrant';
import { v4 as uuidv4 } from 'uuid';

export async function ingestPdf(buffer: Buffer, filename: string) {
  const text = await extractPdfText(buffer);
  const chunks = await splitIntoChunks(text);
  const vectors = await embedChunks(chunks);
  const qdrant = getQdrant();
  await ensureCollection(qdrant);
  const docId = uuidv4();
  await upsertChunks(qdrant, chunks, vectors, filename, undefined, docId);
  return { text, chunkCount: chunks.length, vectorSize: COHERE_EMBEDDING_DIM, docId };
}
