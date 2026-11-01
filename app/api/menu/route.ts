import { NextResponse } from 'next/server';
import { MENU, SIZES, MILKS, SWEETS, SHOT_PRICE, OUTLETS, LEVELS, XP_PER_LEVEL, DROP_MENU_ID, dropEndsAt } from '@/lib/data';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json({
    menu: MENU, sizes: SIZES, milks: MILKS, sweets: SWEETS, shotPrice: SHOT_PRICE,
    outlets: OUTLETS, levels: LEVELS, xpPerLevel: XP_PER_LEVEL,
    drop: { menuId: DROP_MENU_ID, endsAt: dropEndsAt() },
  });
}
