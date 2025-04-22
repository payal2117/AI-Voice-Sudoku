import { NextResponse } from "next/server";
import Player from "@/backend/model/player";

export async function GET() {
  try {
    // Fetch all players and order them by points in descending order
    const players = await Player.findAll({
      order: [['points', 'DESC']],
    });
    
    // Return the sorted players
    return NextResponse.json({
      success: true,
      players: players.map(player => ({
        id: player.id,
        userName: player.userName,
        points: player.points,
      }))
    });
  } catch (error) {
    console.error('Error fetching leaderboard data:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch leaderboard data',
        error: error.message 
      },
      { status: 500 }
    );
  }
}