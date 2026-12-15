// Single source of truth for menu, options, outlets and pricing.
// In production this moves to the database (see README, "Production roadmap").

export type Opts = { size: number; milk: number; sweet: number; shot: boolean };
export type MenuItem = { id: number; name: string; desc: string; price: number; color: 'kesar' | 'yellow' | 'pista' | 'pink'; emoji: string };

export const MENU: MenuItem[] = [
  { id: 1, name: 'Orange Espresso Tonic', desc: 'Double shot over sparkling tonic and fresh orange', price: 289, color: 'kesar', emoji: '🍊' },
  { id: 2, name: 'Pistachio Kesar Cloud Latte', desc: 'Saffron espresso, pistachio cream, salted cloud foam', price: 399, color: 'yellow', emoji: '🌿' },
  { id: 3, name: 'Coconut Cloud Latte', desc: 'Coconut milk, single-origin espresso, toasted coconut', price: 349, color: 'pista', emoji: '🥥' },
  { id: 4, name: 'Dirty Matcha', desc: 'Ceremonial matcha, oat milk, one shot of espresso', price: 389, color: 'pink', emoji: '🍵' },
  { id: 5, name: 'Spanish Latte', desc: 'Condensed milk, double ristretto, velvet texture', price: 329, color: 'kesar', emoji: '🥛' },
  { id: 6, name: 'Nitro Cold Brew', desc: 'Chikmagalur single-origin, 18-hour steep, nitro pour', price: 319, color: 'pink', emoji: '🧊' },
];

export const SIZES = [
  { label: 'Small', delta: 0 },
  { label: 'Medium', delta: 30 },
  { label: 'Large', delta: 60 },
];
export const MILKS = [
  { label: 'Dairy', delta: 0 },
  { label: 'Oat', delta: 40 },
  { label: 'Almond', delta: 40 },
];
export const SWEETS = ['0%', '50%', '100%'];
export const SHOT_PRICE = 40;

export const OUTLETS = [
  { id: 'cyber-hub', name: 'Cyber Hub', city: 'Gurugram', vibe: 'Office crowd, fast lane' },
  { id: 'golf-course-road', name: 'Golf Course Road', city: 'Gurugram', vibe: 'Brunch strip energy' },
  { id: 'connaught-place', name: 'Connaught Place', city: 'Delhi', vibe: 'Inner circle, outer chaos' },
  { id: 'hauz-khas', name: 'Hauz Khas', city: 'Delhi', vibe: 'Village vibes, lake views' },
];

export const LEVELS = ['Decaf NPC', 'Sip Apprentice', 'Latte Menace', 'Espresso Menace', 'Caffeine Deity'];
export const XP_PER_LEVEL = 250;
export const levelOf = (xp: number) => Math.min(LEVELS.length - 1, Math.floor(xp / XP_PER_LEVEL));

/** Weekly drop: a 48 hour window anchored to the unix epoch, so every client agrees on the end time. */
export const DROP_MENU_ID = 2;
export const dropEndsAt = () => {
  const w = 48 * 3600 * 1000;
  return Math.ceil(Date.now() / w) * w;
};

/** Server-side price of one line. Returns null for invalid input. Never trust client prices. */
export function linePrice(menuId: number, o: Opts): number | null {
  const m = MENU.find((x) => x.id === menuId);
  const s = SIZES[o.size];
  const mk = MILKS[o.milk];
  if (!m || !s || !mk || !SWEETS[o.sweet]) return null;
  return m.price + s.delta + mk.delta + (o.shot ? SHOT_PRICE : 0);
}
