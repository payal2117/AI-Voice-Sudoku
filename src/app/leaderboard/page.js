"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const router = useRouter();

  useEffect(() => {
    fetchLeaderboardData();
  }, []);

  const fetchLeaderboardData = async () => {
    try {
      setLoading(true);
      // GraphQL query to fetch all players sorted by points
      const response = await fetch('/api/leaderboard', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch leaderboard data');
      }

      const data = await response.json();
      
      if (data.success && data.players) {
        setPlayers(data.players);
      } else {
        throw new Error(data.message || 'Failed to fetch leaderboard data');
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching leaderboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyBadgeColor = (points) => {
    if (points >= 5000) return "bg-purple-100 text-purple-800 border-purple-300";
    if (points >= 3000) return "bg-red-100 text-red-800 border-red-300";
    if (points >= 1000) return "bg-yellow-100 text-yellow-800 border-yellow-300";
    if (points >= 500) return "bg-green-100 text-green-800 border-green-300";
    return "bg-blue-100 text-blue-800 border-blue-300";
  };

  const getDifficultyLabel = (points) => {
    if (points >= 5000) return "Expert";
    if (points >= 3000) return "Advanced";
    if (points >= 1000) return "Intermediate";
    if (points >= 500) return "Novice";
    return "Beginner";
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">AI Voice Sudoku Leaderboard</h1>
          <Link 
            href="/game" 
            className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50"
          >
            Back to Game
          </Link>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : error ? (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              <p>{error}</p>
              <button 
                onClick={fetchLeaderboardData}
                className="mt-2 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          ) : (
            <div>
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Username</th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Points</th>
                      <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Level</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {players.map((player, index) => (
                      <tr key={player.id} className={index < 3 ? "bg-yellow-50" : ""}>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className={`
                              ${index === 0 ? "bg-yellow-400" : 
                                index === 1 ? "bg-gray-300" : 
                                index === 2 ? "bg-amber-600" : "bg-blue-100"} 
                              w-8 h-8 rounded-full flex items-center justify-center font-bold text-white
                            `}>
                              {index + 1}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">{player.userName}</div>
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <div className="text-sm text-gray-900 font-bold">{player.points}</div>
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${getDifficultyBadgeColor(player.points)}`}>
                            {getDifficultyLabel(player.points)}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {players.length === 0 && (
                      <tr>
                        <td colSpan="4" className="py-8 text-center text-gray-500">
                          No players found. Be the first to complete a game!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-8 bg-blue-50 p-4 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-800 mb-2">How Points Work</h3>
                <ul className="list-disc list-inside text-sm text-blue-700">
                  <li>Easy difficulty: 100 points per solved puzzle</li>
                  <li>Medium difficulty: 200 points per solved puzzle</li>
                  <li>Hard difficulty: 300 points per solved puzzle</li>
                  <li>Expert difficulty: 500 points per solved puzzle</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 text-center text-sm text-gray-500 border-t">
          <p>AI Voice Sudoku Leaderboard - Compare your scores with others!</p>
        </div>
      </div>
    </div>
  );
}