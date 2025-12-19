import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import { promises as fs } from 'fs';
import { UPLOADS_DIR } from '@/lib/config';
import { getQdrant, COLLECTION_NAME } from '@/lib/qdrant';
import { removeIngestByDocId } from '@/lib/ingest-log';

export const runtime = 'nodejs';

export async function DELETE(_req: NextRequest, ctx: { params: { docId: string } | Promise<{ docId: string }> }) {
  try {
    const resolved = await Promise.resolve(ctx.params);
    const { docId } = resolved || {};
    if (!docId || typeof docId !== 'string') {
      return NextResponse.json({ success: false, error: 'Missing docId' }, { status: 400 });
    }

    // 1) Delete local PDF if exists
    try {
      const uploadsAbs = path.join(process.cwd(), UPLOADS_DIR);
      const fileAbs = path.join(uploadsAbs, `${docId}.pdf`);
      await fs.unlink(fileAbs).catch(() => {});
    } catch {}

    // 2) Delete Qdrant points by payload filter docId
    try {
      const client = getQdrant();
      await client.delete(COLLECTION_NAME, {
        filter: { must: [{ key: 'docId', match: { value: docId } }] },
        wait: true,
      });
    } catch (e) {
      console.warn('[delete] qdrant delete error', e);
    }

    // 3) Remove from ingest log
    try {
      await removeIngestByDocId(docId);
    } catch (e) {
      console.warn('[delete] log update error', e);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE ingest error:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete ingest' }, { status: 500 });
  }
}
