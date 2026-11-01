import { NextResponse } from 'next/server';
import { getUser, publicUser } from '@/lib/db';

export const dynamic = 'force-dynamic';

export function GET(req: Request) {
  const phone = new URL(req.url).searchParams.get('phone') ?? '';
  if (!/^[6-9]\d{9}$/.test(phone)) return NextResponse.json({ error: 'Invalid phone.' }, { status: 400 });
  return NextResponse.json(publicUser(getUser(phone)));
}
