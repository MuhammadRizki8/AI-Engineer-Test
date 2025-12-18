import { NextResponse } from 'next/server';
import { getRecentIngests } from '@/lib/ingest-log';

export async function GET() {
  try {
    const items = await getRecentIngests(10);
    return NextResponse.json({ success: true, items });
  } catch (e) {
    console.error('recent ingests error', e);
    return NextResponse.json({ success: false, error: 'Failed to load recent ingests' }, { status: 500 });
  }
}
