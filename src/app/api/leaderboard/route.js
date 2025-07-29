import { NextResponse } from "next/server";
import Player from "@/backend/model/player";
import { createClient } from 'redis';

let redisClient = null;

async function getRedisClient() {
  if (!redisClient) {
    redisClient = createClient(); 
    
    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });
    
    await redisClient.connect();
  }
  return redisClient;
}

export async function GET() {
  try {
    // Fetch all players and order them by points in descending order
    const client = await getRedisClient(); 
    let players = await client.json.get("players");

    if(players){
      return NextResponse.json({
        success: true,
        players: players.map(player => ({
          id: player.id,
          userName: player.userName,
          points: player.points,
        }))
      });
    }else { 
      players = await Player.findAll({
        order: [['points', 'DESC']],
      });

      await client.json.set("players", ".", players); 
      await client.expire("players", 10); 
      // Return the sorted players
      return NextResponse.json({
        success: true,
        players: players.map(player => ({
          id: player.id,
          userName: player.userName,
          points: player.points,
        }))
      });
    }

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