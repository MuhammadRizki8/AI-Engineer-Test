import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

export async function splitIntoChunks(text: string, chunkSize = 800, chunkOverlap = 100): Promise<string[]> {
  const splitter = new RecursiveCharacterTextSplitter({ chunkSize, chunkOverlap });
  return splitter.splitText(text);
}
