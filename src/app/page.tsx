'use client';

import { useEffect, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { CopyIcon, RefreshCcwIcon } from 'lucide-react';

// AI Elements Components
import { Conversation, ConversationContent, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { Message, MessageContent, MessageResponse, MessageActions, MessageAction } from '@/components/ai-elements/message';
import { PromptInput, PromptInputBody, PromptInputSubmit, PromptInputTextarea, PromptInputFooter, type PromptInputMessage } from '@/components/ai-elements/prompt-input';
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@/components/ai-elements/reasoning';
import { Loader } from '@/components/ai-elements/loader';
import UploadDialog from '@/components/ingest/upload-dialog';
import RecentItemCard from '@/components/ingest/recent-item-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
// Badge, Button moved into RecentItemCard
import { ScrollArea } from '@/components/ui/scroll-area';
// Tooltip moved into RecentItemCard
// formatBytes used within RecentItemCard
import { RecentItem } from '@/lib/types';

export default function ChatBotPage() {
  const [input, setInput] = useState('');
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const { messages, sendMessage, status, regenerate } = useChat();

  const handleSubmit = (message: PromptInputMessage) => {
    if (!message.text) return;
    sendMessage({ text: message.text });
    setInput('');
  };

  useEffect(() => {
    // initial load of recent ingests
    (async () => {
      try {
        const res = await fetch('/api/ingests/recent');
        const json = await res.json();
        if (json?.success) setRecent(json.items || []);
      } catch {}
    })();
  }, []);

  const refreshRecent = async () => {
    const res = await fetch('/api/ingests/recent');
    const json = await res.json();
    if (json?.success) setRecent(json.items || []);
  };

  return (
    <div className="max-w-7xl mx-auto p-6 h-dvh overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">RAG Chat</h1>
        <UploadDialog onIngestSuccess={() => refreshRecent()} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 h-full min-h-0">
        <div className="flex flex-col min-h-0">
          <Conversation className="flex-1 min-h-0 overflow-auto">
            <ConversationContent>
              {messages.map((message) => (
                <div key={message.id}>
                  {message.parts.map((part, i) => {
                    switch (part.type) {
                      case 'text':
                        return (
                          <Message key={`${message.id}-${i}`} from={message.role}>
                            <MessageContent>
                              <MessageResponse>{part.text}</MessageResponse>
                            </MessageContent>
                            {message.role === 'assistant' && (
                              <MessageActions>
                                <MessageAction onClick={() => regenerate()} label="Retry">
                                  <RefreshCcwIcon className="size-3" />
                                </MessageAction>
                                <MessageAction onClick={() => navigator.clipboard.writeText(part.text)} label="Copy">
                                  <CopyIcon className="size-3" />
                                </MessageAction>
                              </MessageActions>
                            )}
                          </Message>
                        );
                      case 'reasoning':
                        return (
                          <Reasoning key={`${message.id}-${i}`} isStreaming={status === 'streaming' && i === message.parts.length - 1}>
                            <ReasoningTrigger />
                            <ReasoningContent>{part.text}</ReasoningContent>
                          </Reasoning>
                        );
                      case 'tool-invocation':
                        return (
                          <div key={`${message.id}-${i}`} className="text-xs text-muted-foreground italic mb-4">
                            🔧 Calling a tool to retrieve information…
                          </div>
                        );
                      default:
                        return null;
                    }
                  })}
                </div>
              ))}
              {status === 'submitted' && <Loader />}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          <PromptInput onSubmit={handleSubmit} className="mt-4">
            <PromptInputBody>
              <PromptInputTextarea onChange={(e) => setInput(e.target.value)} value={input} placeholder="Ask about the PDF’s contents..." />
            </PromptInputBody>
            <PromptInputFooter>
              <div className="flex-1" />
              <PromptInputSubmit disabled={!input} status={status} />
            </PromptInputFooter>
          </PromptInput>
        </div>

        <aside className="hidden lg:block min-h-0">
          <Card className="h-full flex flex-col">
            <CardHeader className="border-b">
              <CardTitle className="text-base">Recent Ingests</CardTitle>
              <CardDescription>Recently uploaded documents</CardDescription>
              <div className="ml-auto">
                <button className="text-xs underline text-muted-foreground" onClick={refreshRecent}>
                  Refresh
                </button>
              </div>
            </CardHeader>
            <CardContent className="py-4 flex-1 min-h-0">
              {recent.length === 0 ? (
                <div className="text-xs text-muted-foreground">No uploads yet.</div>
              ) : (
                <ScrollArea className="h-full">
                  <div className="space-y-3">
                    {recent.map((r, idx) => (
                      <RecentItemCard key={`${r.filename}-${r.at}-${idx}`} item={r} />
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
