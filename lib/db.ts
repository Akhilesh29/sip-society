// In-memory store for the demo. Data resets when the server restarts.
// Replace with PostgreSQL + Prisma for production (see README).
import { levelOf, Opts } from './data';

export type Status = 'payment_pending' | 'paid' | 'brewing' | 'ready' | 'picked_up' | 'cancelled';
export interface OrderItem { menuId: number; name: string; opts: Opts; price: number }
export interface Order {
  id: string; phone: string; outletId: string; items: OrderItem[]; total: number;
  status: Status; pickupCode: string; createdAt: number; paidAt?: number; auto: boolean; xpAwarded: boolean;
}
export interface User { phone: string; xp: number; streak: number; lastOrderDay: string; orders: number }

const g = globalThis as unknown as { __sip?: { users: Record<string, User>; orders: Order[] } };
g.__sip ??= { users: {}, orders: [] };
export const db = g.__sip;

export function getUser(phone: string): User {
  return (db.users[phone] ??= { phone, xp: 0, streak: 0, lastOrderDay: '', orders: 0 });
}
export const publicUser = (u: User) => ({ ...u, level: levelOf(u.xp) });

const day = (d = new Date()) => d.toISOString().slice(0, 10);

/** XP and streak are awarded once, when the order is ready. */
export function setStatus(o: Order, s: Status) {
  o.status = s;
  if (s === 'ready' && !o.xpAwarded) {
    o.xpAwarded = true;
    const u = getUser(o.phone);
    u.xp += Math.round(o.total / 10);
    u.orders += 1;
    const today = day();
    if (u.lastOrderDay !== today) {
      const y = day(new Date(Date.now() - 86400000));
      u.streak = u.lastOrderDay === y ? Math.min(7, u.streak + 1) : 1;
      u.lastOrderDay = today;
    }
  }
}

/** Demo only: simulates the store so you can try the customer flow alone. */
export function tick(o: Order) {
  if (process.env.DEMO_AUTO === 'off' || !o.auto || !o.paidAt) return;
  const t = Date.now() - o.paidAt;
  if (o.status === 'paid' && t > 5000) setStatus(o, 'brewing');
  if (o.status === 'brewing' && t > 12000) setStatus(o, 'ready');
}

export const newId = () => 'SS' + Math.random().toString(36).slice(2, 8).toUpperCase();
export const newCode = () => Math.random().toString(36).slice(2, 6).toUpperCase();
