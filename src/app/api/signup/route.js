import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();
    console.log('Signup data received:', body);
    
    const response = await fetch('http://localhost:3000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          mutation CreatePlayer($email: String!, $password: String!, $username: String!) {
            createPlayer(email: $email, password: $password, username: $username) {
              id
              email
              userName
            }
          }
        `,
        variables: {
          email: body.email,
          password: body.password,
          username: body.username
        }
      })
    });
    
    const graphqlResult = await response.json();
    
    if (graphqlResult.errors) {
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to create user', 
        errors: graphqlResult.errors 
      }, { status: 400 });
    }
    
    const playerData = graphqlResult.data?.createPlayer;
    
    if (playerData) {
      return NextResponse.json({
        success: true,
        message: 'User created successfully',
        data: playerData
      });
    } else {
      return NextResponse.json({
        success: false,
        message: 'Failed to create user',
      }, { status: 500 });
    }
    
  } catch (error) {
    console.error('Error processing signup data:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to process signup data' },
      { status: 500 }
    );
  }
}