'use client';

import { FileTextIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatBytes } from '@/lib/utils';
import type { RecentItem } from '@/lib/types';

type RecentItemCardProps = {
  item: RecentItem;
};

export default function RecentItemCard({ item }: RecentItemCardProps) {
  const { filename, docId, chunkCount, size, at, previewText } = item;

  return (
    <div className="border rounded-md p-3 overflow-hidden">
      <div className="flex items-start gap-2">
        <FileTextIcon className="size-4 mt-0.5 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium truncate" title={filename}>
            {docId ? (
              <a href={`/files/${docId}`} target="_blank" rel="noopener noreferrer" className="hover:underline block truncate" aria-label={`Open ${filename}`}>
                {filename}
              </a>
            ) : (
              filename
            )}
          </div>
          <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
            <Badge variant="secondary">{chunkCount} chunks</Badge>
            {size ? <Badge variant="outline">{formatBytes(size)}</Badge> : null}
            <span title={new Date(at).toISOString()}>{new Date(at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
          </div>
        </div>
      </div>

      {previewText ? (
        <Tooltip>
          <TooltipTrigger className="mt-2 text-xs text-muted-foreground text-left wrap-break-word">
            <span className="line-clamp-2 wrap-break-word">{previewText}</span>
          </TooltipTrigger>
          <TooltipContent className="max-w-sm whitespace-pre-wrap wrap-break-word text-left">{previewText}</TooltipContent>
        </Tooltip>
      ) : null}

      {docId ? (
        <div className="mt-2 flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`/files/${docId}`} target="_blank" rel="noopener noreferrer">
              Open PDF
            </a>
          </Button>
          <div className="text-[10px] text-muted-foreground break-all">docId: {docId}</div>
        </div>
      ) : null}
    </div>
  );
}
