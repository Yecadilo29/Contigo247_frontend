import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Liveness probe for Docker / orchestrators (excluded from auth middleware).
export function GET() {
  return NextResponse.json({ status: 'ok' });
}
