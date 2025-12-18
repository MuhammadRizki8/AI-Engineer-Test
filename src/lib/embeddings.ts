import { embedMany } from 'ai';
import { cohere } from '@ai-sdk/cohere';

export const COHERE_EMBEDDING_MODEL = 'embed-multilingual-v3.0';
export const COHERE_EMBEDDING_DIM = 1024;

export async function embedChunks(chunks: string[]): Promise<number[][]> {
  if (!chunks.length) return [];
  const { embeddings } = await embedMany({
    model: cohere.embedding(COHERE_EMBEDDING_MODEL),
    values: chunks,
  });
  return embeddings as number[][];
}
