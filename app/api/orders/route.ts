import { NextResponse } from 'next/server';
import { OUTLETS, MENU, linePrice, Opts } from '@/lib/data';
import { db, newId, newCode, tick, Order, OrderItem } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Create an order. Prices are always recomputed on the server.
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || !/^[6-9]\d{9}$/.test(String(b.phone))) return NextResponse.json({ error: 'Log in first.' }, { status: 401 });
  if (!OUTLETS.some((o) => o.id === b.outletId)) return NextResponse.json({ error: 'Unknown outlet.' }, { status: 400 });
  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 10) return NextResponse.json({ error: 'Bag must have 1 to 10 drinks.' }, { status: 400 });

  const items: OrderItem[] = [];
  for (const it of b.items) {
    const opts: Opts = { size: Number(it.size), milk: Number(it.milk), sweet: Number(it.sweet), shot: Boolean(it.shot) };
    const price = linePrice(Number(it.menuId), opts);
    const m = MENU.find((x) => x.id === Number(it.menuId));
    if (price === null || !m) return NextResponse.json({ error: 'Invalid item in bag.' }, { status: 400 });
    items.push({ menuId: m.id, name: m.name, opts, price });
  }
  const order: Order = {
    id: newId(), phone: b.phone, outletId: b.outletId, items,
    total: items.reduce((a, i) => a + i.price, 0), status: 'payment_pending',
    pickupCode: newCode(), createdAt: Date.now(), auto: true, xpAwarded: false,
  };
  db.orders.push(order);
  return NextResponse.json(order, { status: 201 });
}

// Store dashboard: live queue for one outlet.
export function GET(req: Request) {
  const outlet = new URL(req.url).searchParams.get('outlet');
  const live = db.orders.filter((o) => (!outlet || o.outletId === outlet) && ['paid', 'brewing', 'ready'].includes(o.status));
  live.forEach(tick);
  const after = db.orders.filter((o) => (!outlet || o.outletId === outlet) && ['paid', 'brewing', 'ready'].includes(o.status));
  return NextResponse.json(after.sort((a, b) => (a.paidAt ?? 0) - (b.paidAt ?? 0)));
}
