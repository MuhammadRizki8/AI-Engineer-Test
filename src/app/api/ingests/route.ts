import { NextRequest, NextResponse } from 'next/server';
import { assertPdf, assertSize } from '@/lib/validation';
import { ingestPdf } from '@/lib/ingest';
import { appendIngest } from '@/lib/ingest-log';
import { PREVIEW_CHAR_COUNT, UPLOADS_DIR } from '@/lib/config';
import path from 'path';
import { promises as fs } from 'fs';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const file = form.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'No file provided.' }, { status: 400 });
    }

    try {
      assertPdf(file);
      assertSize(file);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Invalid file';
      return NextResponse.json({ success: false, error: message }, { status: 400 });
    }

    console.log('[ingest] start', { filename: file.name, size: file.size });
    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await ingestPdf(buffer, file.name);

    // Save raw PDF locally under data/uploads/<docId>.pdf
    try {
      const uploadsAbs = path.join(process.cwd(), UPLOADS_DIR);
      await fs.mkdir(uploadsAbs, { recursive: true });
      const savedAbs = path.join(uploadsAbs, `${result.docId}.pdf`);
      await fs.writeFile(savedAbs, buffer);
      const storedPath = path.relative(process.cwd(), savedAbs).replace(/\\/g, '/');

      await appendIngest({
        filename: file.name,
        originalName: file.name,
        chunkCount: result.chunkCount,
        at: new Date().toISOString(),
        docId: result.docId,
        storedPath,
        size: file.size,
        mime: file.type,
        previewText: (result.text || '').slice(0, PREVIEW_CHAR_COUNT),
      });
      console.log('[ingest] done', { filename: file.name, chunkCount: result.chunkCount, docId: result.docId, storedPath });

      return NextResponse.json({
        success: true,
        text: result.text,
        message: `Berhasil mengolah ${result.chunkCount} potongan dokumen.`,
        chunkCount: result.chunkCount,
        docId: result.docId,
        storedPath,
        size: file.size,
        mime: file.type,
      });
    } catch (e) {
      console.warn('[ingest] file save skipped', e);
      await appendIngest({ filename: file.name, chunkCount: result.chunkCount, at: new Date().toISOString(), docId: result.docId });
      return NextResponse.json({ success: true, text: result.text, message: `Berhasil mengolah ${result.chunkCount} potongan dokumen.`, chunkCount: result.chunkCount, docId: result.docId });
    }
  } catch (error: unknown) {
    console.error('Ingest error:', error);
    return NextResponse.json({ success: false, error: 'Failed to ingest PDF.' }, { status: 500 });
  }
}
