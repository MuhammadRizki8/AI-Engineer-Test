import { streamText, UIMessage, convertToModelMessages, tool, stepCountIs } from 'ai';
import { groq } from '@ai-sdk/groq';
import { z } from 'zod';
import { retrieveDocuments } from '@/lib/retrieval';

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  // Extract last user text for logging visibility
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const lastUserText = lastUser
    ? lastUser.parts
        .filter((p) => p.type === 'text')
        .map((p) => p.text as string)
        .join(' ')
    : '';
  console.log('[chat] request', lastUserText);

  const result = streamText({
    model: groq('qwen/qwen3-32b'),
    messages: convertToModelMessages(messages),
    temperature: 0,
    system: `You are a retrieval-augmented assistant for this chat.

  Core rules:
  - Always check the knowledge base using the getInformation tool before answering.
  - Only answer using information grounded in tool results (do not rely on outside knowledge).
  - If no relevant information is found, respond exactly: "Sorry, I don't know."
  - Prefer concise, clear answers tailored to the user's question.

  Tool usage:
    - If the user asks multiple distinct questions in one message, split them into atomic questions and call getInformation once per question (do not merge separate questions into a single query).
    - Cap tool calls at 3 per turn; if more are needed, ask the user to confirm which to prioritize.
    - If results are noisy or conflicting, acknowledge uncertainty and summarize the most consistent facts.

  Citations and synthesis:
  - Where helpful, briefly mention the source filenames.
  - Do not fabricate sources or facts, and do not expose raw tool JSON.

  Language: English.`,
    // Allow time for tool call and then a final answer
    // Allow multiple tool calls (split questions) and a final answer
    stopWhen: stepCountIs(5),
    tools: {
      getInformation: tool({
        description: 'get information from your knowledge base to answer questions. Use this tool to find relevant documents or data that can help answer user queries accurately.',
        inputSchema: z.object({
          question: z.string().min(1).describe('User question'),
        }),
        execute: async ({ question }) => {
          const q = question && question.trim() ? question : (lastUserText || '').trim();
          if (!q) {
            console.warn('[chat.tool.getInformation] missing question');
            return [];
          }
          console.log('[chat.tool.getInformation] question', q);
          const sources = await retrieveDocuments(q, {
            topK: 10,
            prefetchK: 16,
            minScore: 0.2,
          });
          //   console.log('[chat.tool.getInformation] sources', {
          //     count: sources.length,
          //     previews: sources.slice(0, 4).map((s: any) => {
          //       const raw = s?.content ?? s?.text ?? '';
          //       const text = typeof raw === 'string' ? raw : String(raw ?? '');
          //       return text.length > 200 ? `${text.slice(0, 200)}…` : text;
          //     }),
          //   });
          return sources;
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse({
    sendReasoning: true,
  });
}
