'use client';

import { useEffect, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { CopyIcon, FileTextIcon, RefreshCcwIcon } from 'lucide-react';

// Import AI Elements Components
import { Conversation, ConversationContent, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { Message, MessageContent, MessageResponse, MessageActions, MessageAction } from '@/components/ai-elements/message';
import { PromptInput, PromptInputBody, PromptInputSubmit, PromptInputTextarea, PromptInputFooter, type PromptInputMessage } from '@/components/ai-elements/prompt-input';
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@/components/ai-elements/reasoning';
import { Loader } from '@/components/ai-elements/loader';
import UploadDialog from '@/components/ingest/upload-dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

type RecentItem = {
  filename: string;
  chunkCount: number;
  at: string;
  docId?: string;
  storedPath?: string;
  size?: number;
  mime?: string;
  previewText?: string;
};

function formatBytes(bytes?: number) {
  if (!bytes && bytes !== 0) return '';
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const val = bytes / Math.pow(1024, i);
  return `${val.toFixed(val >= 10 || i === 0 ? 0 : 1)} ${sizes[i]}`;
}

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
    <div className="max-w-7xl mx-auto p-6 h-screen flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-semibold">RAG Chat</h1>
        <UploadDialog onIngestSuccess={() => refreshRecent()} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 h-full">
        <div className="flex flex-col min-h-0">
          <Conversation className="h-full">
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
                            🔧 Memanggil alat untuk mengambil informasi…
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
              <PromptInputTextarea onChange={(e) => setInput(e.target.value)} value={input} placeholder="Tanyakan isi PDF..." />
            </PromptInputBody>
            <PromptInputFooter>
              <div className="flex-1" />
              <PromptInputSubmit disabled={!input} status={status} />
            </PromptInputFooter>
          </PromptInput>
        </div>

        <aside className="hidden lg:block min-h-0">
          <Card className="h-full">
            <CardHeader className="border-b">
              <CardTitle className="text-base">Recent Ingests</CardTitle>
              <CardDescription>Dokumen terbaru yang diunggah</CardDescription>
              <div className="ml-auto">
                <button className="text-xs underline text-muted-foreground" onClick={refreshRecent}>
                  Refresh
                </button>
              </div>
            </CardHeader>
            <CardContent className="py-4">
              {recent.length === 0 ? (
                <div className="text-xs text-muted-foreground">Belum ada unggahan.</div>
              ) : (
                <ScrollArea className="h-[calc(100vh-220px)]">
                  <div className="space-y-3 pr-2">
                    {recent.map((r, idx) => (
                      <div key={`${r.filename}-${r.at}-${idx}`} className="border rounded-md p-3">
                        <div className="flex items-start gap-2">
                          <FileTextIcon className="size-4 mt-0.5 text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium truncate" title={r.filename}>
                              {r.docId ? (
                                <a href={`/files/${r.docId}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                  {r.filename}
                                </a>
                              ) : (
                                r.filename
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                              <Badge variant="secondary">{r.chunkCount} chunks</Badge>
                              {r.size ? <Badge variant="outline">{formatBytes(r.size)}</Badge> : null}
                              <span>{new Date(r.at).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                        {r.previewText ? (
                          <Tooltip>
                            <TooltipTrigger className="mt-2 text-xs text-muted-foreground line-clamp-2 text-left">{r.previewText}</TooltipTrigger>
                            <TooltipContent className="max-w-sm whitespace-pre-wrap text-left">{r.previewText}</TooltipContent>
                          </Tooltip>
                        ) : null}
                        {r.docId ? (
                          <div className="mt-2 flex items-center gap-2">
                            <Button asChild variant="outline" size="sm">
                              <a href={`/files/${r.docId}`} target="_blank" rel="noopener noreferrer">
                                Open PDF
                              </a>
                            </Button>
                            <div className="text-[10px] text-muted-foreground">docId: {r.docId}</div>
                          </div>
                        ) : null}
                      </div>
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
