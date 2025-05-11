import { NextResponse } from 'next/server';
import { getSession } from '@/lib';

// GraphQL fetch function for adding points
async function addPointsMutation(id, points) {
  try {
    const response = await fetch('http://localhost:3000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          mutation AddPoints($id: Int!, $points: Int!) {
            addPoints(id: $id, points: $points) {
              id
              email
              userName
              points
            }
          }
        `,
        variables: {
          id: parseInt(id),
          points: parseInt(points)
        }
      })
    });
    
    const result = await response.json();
    
    if (result.errors) {
      console.error('GraphQL errors:', result.errors);
      throw new Error('Failed to add points');
    }
    
    return result.data?.addPoints;
  } catch (error) {
    console.error('Error adding points:', error);
    throw error;
  }
}

export async function POST(request) {
  try {
    // Parse request body
    const body = await request.json();
    const { points } = body;
    
    if (!points || isNaN(parseInt(points))) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid request. Points parameter is required and must be a number.' 
      }, { status: 400 });
    }

    // Get user session from cookie
    const session = await getSession();
    
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ 
        success: false, 
        message: 'Authentication required' 
      }, { status: 401 });
    }

    // Get user ID from session
    const userId = session.user.id;

    // Add points using GraphQL mutation
    const updatedPlayer = await addPointsMutation(userId, parseInt(points));
    
    if (!updatedPlayer) {
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to update points' 
      }, { status: 500 });
    }

    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Points added successfully',
      data: {
        userId: updatedPlayer.id,
        userName: updatedPlayer.userName,
        points: updatedPlayer.points
      }
    });
  } catch (error) {
    console.error('Error processing request:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Server error' 
    }, { status: 500 });
  }
}