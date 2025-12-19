import { embed, generateText } from 'ai';
import { groq } from '@ai-sdk/groq';
import { cohere } from '@ai-sdk/cohere';
import { CohereClient } from 'cohere-ai';
import { getQdrant, COLLECTION_NAME } from './qdrant';
import { COHERE_API_KEY, EMBED_MODEL_NAME, RERANK_MODEL_NAME } from '@/lib/config';
import { RetrievedSource, RetrieveOptions, DocumentChunkPayload, ScoredPointLite } from './types';

const cohereClient = new CohereClient({ token: COHERE_API_KEY });

export async function retrieveDocuments(question: string, options: RetrieveOptions = {}): Promise<RetrievedSource[]> {
  const topK = options.topK ?? 4;
  const prefetchK = options.prefetchK ?? Math.max(topK * 3, 12);
  const minScore = options.minScore ?? 0;
  //   console.log('[retrieval] start', { question, topK, prefetchK, minScore });

  // 1) HyDE: Generate a hypothetical passage based on the question
  const hydeGen = await generateText({
    model: groq('llama-3.1-8b-instant'),
    prompt: `You are a retrieval assistant.
Generate a concise hypothetical passage that likely contains the answer to the question.
Do not answer the question; instead produce a neutral, fact-style paragraph suitable for search.

Question: ${question}

Hypothetical passage:`,
    temperature: 0,
  });
  const hydeText = (hydeGen?.text || '').trim();

  // 2) Create embeddings for both the user query and HyDE passage
  const [{ embedding: queryEmbedding }, { embedding: hydeEmbedding }] = await Promise.all([
    embed({
      model: cohere.textEmbeddingModel(EMBED_MODEL_NAME),
      value: question,
      providerOptions: { cohere: { inputType: 'search_query' } },
    }),
    embed({
      model: cohere.textEmbeddingModel(EMBED_MODEL_NAME),
      value: hydeText || question,
      providerOptions: { cohere: { inputType: 'search_document' } },
    }),
  ]);

  // 3) Dual search in Qdrant and merge
  const qdrant = getQdrant();
  const [queryResults, hydeResults]: [ScoredPointLite[], ScoredPointLite[]] = await Promise.all([
    qdrant.search(COLLECTION_NAME, {
      vector: queryEmbedding,
      limit: prefetchK,
      with_payload: true,
      with_vector: false,
    }),
    qdrant.search(COLLECTION_NAME, {
      vector: hydeEmbedding,
      limit: prefetchK,
      with_payload: true,
      with_vector: false,
    }),
  ]);

  // Merge and dedupe by point id
  const merged: ScoredPointLite[] = [...queryResults, ...hydeResults];
  const dedupMap = new Map<string, ScoredPointLite>();
  for (const r of merged) {
    const id = String(r.id);
    if (!dedupMap.has(id)) dedupMap.set(id, r);
  }
  const uniqueResults: ScoredPointLite[] = Array.from(dedupMap.values());

  // 4) Rerank via Cohere SDK
  const docs = uniqueResults.map((r) => {
    const payload = (r.payload as unknown as DocumentChunkPayload) || {};
    return String(payload.text ?? '');
  });
  const rerankResp = await cohereClient.rerank({
    model: RERANK_MODEL_NAME,
    query: question,
    documents: docs,
    topN: Math.min(topK, docs.length),
  });

  const ranked = rerankResp.results
    .map((rr) => {
      const base = uniqueResults[rr.index];
      const payload = (base?.payload as unknown as DocumentChunkPayload) || {};
      return {
        content: payload.text as string | undefined,
        title: payload.filename as string | undefined,
        score: base?.score as number | undefined,
        rerankScore: rr.relevanceScore ?? undefined,
      } as RetrievedSource;
    })
    .filter((r) => (r.rerankScore ?? 0) >= minScore)
    .slice(0, topK);

  return ranked;
}
