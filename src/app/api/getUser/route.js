import { NextResponse } from 'next/server';
import { getSession } from '../../../lib';

export async function GET(request) {
  const session = await getSession();

  if (!session) {
    return NextResponse.json({ success: false }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    user: session.user,
    message: "Welcome to the game!"
  });
}
