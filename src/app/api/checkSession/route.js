import { NextResponse } from 'next/server';
import { getSession } from '@/lib';

export async function GET() {
  try {
    // Get the session from cookies
    const session = await getSession();
    
    // Check if there's a valid session and it hasn't expired
    if (session && session.user && new Date(session.expires) > new Date()) {
      return NextResponse.json({
        authenticated: true,
        user: {
          id: session.user.id,
          email: session.user.email,
          userName: session.user.userName
        }
      });
    } else {
      return NextResponse.json({
        authenticated: false,
        message: 'No valid session found'
      });
    }
  } catch (error) {
    console.error('Error checking session:', error);
    return NextResponse.json(
      { authenticated: false, message: 'Error validating session' },
      { status: 500 }
    );
  }
}