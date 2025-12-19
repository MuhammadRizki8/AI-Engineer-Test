import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { groq } from '@ai-sdk/groq';
import { retrieveDocuments } from '@/lib/retrieval';

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const { question }: { question: string } = await req.json();
    const q = (question || '').trim();
    if (!q) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 });
    }

    const sources = await retrieveDocuments(q, { topK: 8, prefetchK: 24, minScore: 0 });

    const context = sources.map((s, i) => `[#${i + 1}] ${s.title || 'Untitled'}\n${(s.content || '').slice(0, 1200)}`).join('\n\n');

    const { text } = await generateText({
      model: groq('llama-3.1-8b-instant'),
      temperature: 0,
      prompt: `You are a helpful assistant. Answer the question using the provided context.
If the answer is not present, say you don't know.
Cite sources inline as [#n] where n corresponds to the context entries.

Question: ${q}

Context:\n${context}

Answer:`,
    });

    return NextResponse.json({ answer: text, sources });
  } catch (err: unknown) {
    console.error('[ask] error', err);
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 });
  }
}
