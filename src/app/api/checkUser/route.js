import { NextResponse } from 'next/server';
import { encrypt } from '@/lib';

export async function POST(request) {
  try {
    const body = await request.json();
    console.log('User data received:', body);
    
    // Make GraphQL query
    const response = await fetch('http://localhost:3000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          query GetPlayer($player: GetPlayer!) {
            player(player: $player) {
              id
              email
              userName
            }
          }
        `,
        variables: {
          player: {
            email: body.email,
            password: body.password
          }
        }
      })
    });
    
    const graphqlResult = await response.json();
    
    if (graphqlResult.errors) {
      return NextResponse.json({ 
        success: false, 
        message: 'GraphQL query failed', 
        errors: graphqlResult.errors 
      }, { status: 400 });
    }
    
    const playerData = graphqlResult.data?.player;
    
    if (playerData) {
      const user = {
        id: playerData.id,
        email: playerData.email,
        userName: playerData.userName
      };
      
      const expires = new Date(Date.now() + 30 * 60 * 1000);
      
      const session = await encrypt({ user, expires });
      
      const response = NextResponse.json({
        success: true,
        message: 'User found',
        data: playerData
      });
      
      response.cookies.set({
        name: "session",
        value: session,
        httpOnly: true,
        expires: expires,
        path: "/"
      });
      
      return response;
    } else {
      return NextResponse.json({
        success: false,
        message: 'User not found or invalid credentials',
      }, { status: 404 });
    }
    
  } catch (error) {
    console.error('Error processing user data:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to process user data' },
      { status: 500 }
    );
  }
}