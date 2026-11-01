import { NextResponse } from 'next/server';
import { getUser, publicUser } from '@/lib/db';

// Demo auth: any valid Indian mobile number + OTP 1234.
// Production: send a real OTP (MSG91 / Twilio Verify), rate-limit, issue a JWT in an httpOnly cookie.
export async function POST(req: Request) {
  const { phone, otp } = await req.json().catch(() => ({}));
  if (!/^[6-9]\d{9}$/.test(String(phone))) return NextResponse.json({ error: 'Enter a valid 10 digit mobile number.' }, { status: 400 });
  if (otp !== '1234') return NextResponse.json({ error: 'Wrong OTP. In demo mode the OTP is 1234.' }, { status: 401 });
  return NextResponse.json(publicUser(getUser(phone)));
}
