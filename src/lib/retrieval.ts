import { embed } from 'ai';
import { cohere } from '@ai-sdk/cohere';
import { CohereClient } from 'cohere-ai';
import { getQdrant, COLLECTION_NAME } from './qdrant';
import { COHERE_API_KEY, EMBED_MODEL_NAME, RERANK_MODEL_NAME } from '@/lib/config';

export type RetrievedSource = {
  content?: string;
  title?: string;
  score?: number;
  rerankScore?: number;
};

type RetrieveOptions = {
  topK?: number; // final top N after rerank
  prefetchK?: number; // initial Qdrant search size
  minScore?: number; // minimum rerankScore to include
};

const cohereClient = new CohereClient({ token: COHERE_API_KEY });

export async function retrieveDocuments(question: string, options: RetrieveOptions = {}): Promise<RetrievedSource[]> {
  const topK = options.topK ?? 4;
  const prefetchK = options.prefetchK ?? Math.max(topK * 3, 12);
  const minScore = options.minScore ?? 0;
  //   console.log('[retrieval] start', { question, topK, prefetchK, minScore });

  const { embedding } = await embed({
    model: cohere.textEmbeddingModel(EMBED_MODEL_NAME),
    value: question,
    providerOptions: { cohere: { inputType: 'search_query' } },
  });

  const qdrant = getQdrant();
  const results = await qdrant.search(COLLECTION_NAME, {
    vector: embedding,
    limit: prefetchK,
    with_payload: true,
    with_vector: false,
  });
  //   console.log('[retrieval] qdrant', { results: results.length });

  const docs = results.map((r) => String((r.payload as { text?: string } | undefined)?.text ?? ''));

  // Rerank via Cohere SDK (stable API)
  const rerankResp = await cohereClient.rerank({
    model: RERANK_MODEL_NAME,
    query: question,
    documents: docs,
    topN: Math.min(topK, docs.length),
  });

  const ranked = rerankResp.results
    .map((rr) => {
      const base = results[rr.index];
      const payload = (base?.payload as { text?: string; filename?: string } | undefined) || {};
      return {
        content: payload.text as string | undefined,
        title: payload.filename as string | undefined,
        score: base?.score as number | undefined,
        rerankScore: rr.relevanceScore ?? undefined,
      } as RetrievedSource;
    })
    .filter((r) => (r.rerankScore ?? 0) >= minScore)
    .slice(0, topK);

  //   console.log('[retrieval] ranked', {
  //     count: ranked.length,
  //     top: ranked.slice(0, topK).map((r) => ({ title: r.title, rerankScore: r.rerankScore, score: r.score })),
  //   });
  return ranked;
}
