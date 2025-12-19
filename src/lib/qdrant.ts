import { QdrantClient } from '@qdrant/js-client-rest';
import { v4 as uuidv4 } from 'uuid';

export const COLLECTION_NAME = 'document_chunks';
export const VECTOR_SIZE = 1024;

export function getQdrant(): QdrantClient {
  const url = process.env.QDRANT_URL || 'http://localhost:6333';
  return new QdrantClient({ url });
}

export async function ensureCollection(client: QdrantClient, name = COLLECTION_NAME) {
  const collections = await client.getCollections();
  if (!collections.collections.find((c) => c.name === name)) {
    await client.createCollection(name, {
      vectors: { size: VECTOR_SIZE, distance: 'Cosine' },
    });
  }
}

export async function upsertChunks(client: QdrantClient, chunks: string[], vectors: number[][], filename: string, name = COLLECTION_NAME, docId?: string) {
  const ingestedAt = new Date().toISOString();
  const points = chunks.map((text, i) => ({
    id: uuidv4(),
    vector: vectors[i],
    payload: { text, filename, docId, chunkIndex: i, ingestedAt },
  }));
  await client.upsert(name, { points });
}
