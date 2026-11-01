import { NextResponse } from 'next/server';
import { db, setStatus, tick, Status } from '@/lib/db';

export const dynamic = 'force-dynamic';

export function GET(_: Request, { params }: { params: { id: string } }) {
  const o = db.orders.find((x) => x.id === params.id);
  if (!o) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  tick(o);
  return NextResponse.json(o);
}

// Store dashboard moves an order forward. Only forward transitions are allowed.
const NEXT: Record<string, Status> = { paid: 'brewing', brewing: 'ready', ready: 'picked_up' };

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const o = db.orders.find((x) => x.id === params.id);
  if (!o) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  const { status } = await req.json().catch(() => ({}));
  if (NEXT[o.status] !== status) return NextResponse.json({ error: `Cannot move ${o.status} to ${status}.` }, { status: 409 });
  o.auto = false; // the store has taken over, stop the demo auto-advance
  setStatus(o, status);
  return NextResponse.json(o);
}
