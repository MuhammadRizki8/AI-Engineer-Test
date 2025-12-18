import { NextRequest, NextResponse } from 'next/server';
import { UPLOADS_DIR } from '@/lib/config';
import path from 'path';
import { promises as fs } from 'fs';

export const runtime = 'nodejs';

// In dev with Turbopack, params is a Promise and must be awaited
type MaybePromise<T> = T | Promise<T>;

export async function GET(_req: NextRequest, ctx: { params: MaybePromise<{ docId: string }> }) {
  const resolved = await Promise.resolve(ctx.params);
  const { docId } = resolved || {};
  if (!docId) {
    return NextResponse.json({ error: 'Missing docId' }, { status: 400 });
  }
  try {
    const uploadsAbs = path.join(process.cwd(), UPLOADS_DIR);
    const fileAbs = path.join(uploadsAbs, `${docId}.pdf`);
    const data = await fs.readFile(fileAbs);
    return new NextResponse(data, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Content-Disposition': `inline; filename="${docId}.pdf"`,
      },
    });
  } catch {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }
}
