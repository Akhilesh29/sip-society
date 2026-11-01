import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// MOCK UPI payment. In production this is replaced by a gateway order (Razorpay / Cashfree)
// and a signature-verified, idempotent webhook that marks the order paid.
export function POST(_: Request, { params }: { params: { id: string } }) {
  const o = db.orders.find((x) => x.id === params.id);
  if (!o) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (o.status === 'payment_pending') { o.status = 'paid'; o.paidAt = Date.now(); }
  return NextResponse.json(o);
}
