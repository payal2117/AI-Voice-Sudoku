"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mic, Loader2, Volume2 } from "lucide-react";

export default function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const router = useRouter();
  const [showTextInput, setShowTextInput] = useState(false);
  const [command, setCommand] = useState("");
  const [message, setMessage] = useState("Welcome to Leaderboard");
  const [isListening, setIsListening] = useState(false);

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

  const speakResponse = async (text) => {
    try {
      await fetch("http://localhost:5000/api/speak", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text }),
      });
    } catch (error) {
      console.error("Error with text-to-speech:", error);
    }
  };

     useEffect(() => {
      const handleKeyDown = (event) => {
        if (document.activeElement.tagName !== 'INPUT' && 
            document.activeElement.tagName !== 'TEXTAREA' && 
            event.code === "Space") {
          event.preventDefault();
          if (isListening) {
            stopListening();
          } else {
            startListening();
          }
        }
      };
    
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isListening]);
    
  
     const stopListening = () => {
      setIsListening(false);
      setMessage("Stopped listening");
      speakResponse("Stopped listening");
    };
  
    const startListening = async () => {
      setIsListening(true);
      setMessage("Listening...");
      speakResponse("Listening...");
  
      try {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        
        const response = await fetch("http://localhost:5000/api/listen", {
          method: "POST",
        });
        
        const data = await response.json();
  
        if (data.status === "error") {
          setMessage("I couldn't understand you. Please try again.");
          setCommand("");
        } else {
          setCommand(data.command);
          processCommand(data.command);
        }
      } catch (error) {
        console.error("Error in voice recognition:", error);
        if (error.name === 'NotAllowedError') {
          setMessage("Microphone access was denied. Please allow microphone access.");
        } else {
          setMessage("Error connecting to server");
        }
      } finally {
        setIsListening(false);
      }
    };

const processCommand = async (commandText) => {
    try {
      const response = await fetch("http://localhost:5000/api/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem('jwtToken')}` // Add auth token
        },
        body: JSON.stringify({ command: commandText }),
      });
      
      const data = await response.json();
      console.log("Server response:", data);

      let parsedCommand = {};
      if (data.processed) {
        try {
          parsedCommand = JSON.parse(data.processed);
          console.log("Parsed command:", parsedCommand);
        } catch (parseError) {
          console.error("Error parsing processed command:", parseError);
          setMessage("Sorry, I couldn't understand that command.");
          speakResponse("Sorry, I couldn't understand that command.");
          return;
        }
      }

      
      if (parsedCommand.command_type === 'gamepage') {
        // Handle game page navigation
        if (parsedCommand.action === 'new_game') {
          speakResponse("Starting a new game. Good luck!");
          router.push('/game');
        } 
        else if (parsedCommand.action === 'previous_game') {
          speakResponse("Returning to your previous game.");
          router.push('/game?continue=true');
        }
      }
      else if (parsedCommand.command_type === 'auth') {
        // Handle authentication commands
        if (parsedCommand.action === 'login') {
          speakResponse("Navigating to login...");
          router.push('/login');
        }
        else if (parsedCommand.action === 'logout') {
          speakResponse("Logging you out...");
          localStorage.removeItem('jwtToken');
          router.push('/');
        }
      }
      else if (parsedCommand.command_type === 'leaderboard') {
        // Handle leaderboard commands
        if (parsedCommand.action === 'show') {
          if (parsedCommand.data && parsedCommand.data.topPlayers) {
            const top3 = parsedCommand.data.topPlayers.slice(0, 3);
            const message = `Leaderboard: 1st ${top3[0].username} with ${top3[0].points} points, 
                            2nd ${top3[1].username} with ${top3[1].points} points, 
                            3rd ${top3[2].username} with ${top3[2].points} points`;
            setMessage(message);
            speakResponse(message);
          }
        }
        else if (parsedCommand.action === 'my_position') {
          if (parsedCommand.data && parsedCommand.data.position) {
            const pos = parsedCommand.data.position;
            const message = `You are ranked ${pos.rank} with ${pos.points} points`;
            setMessage(message);
            speakResponse(message);
          }
        }
      }
      // Handle general messages
      else if (parsedCommand.message) {
        setMessage(parsedCommand.message);
        speakResponse(parsedCommand.message);
      }
    } catch (error) {
      console.error("Error processing command:", error);
      setMessage("Error connecting to server");
      speakResponse("Sorry, I'm having trouble connecting to the server.");
    }
  };

// Helper function for form field commands
const handleFormFieldCommand = (command) => {
  const { field_name, field_value } = command;
  // Implement your form field handling logic here
  console.log(`Setting ${field_name} to ${field_value}`);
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
           <div className="p-4 bg-gray-50 border-b">
                          <button
                            id="speak-button"
                            onClick={startListening}
                            disabled={isListening}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium w-full justify-center ${
                              isListening
                                ? "bg-red-100 text-red-700 border border-red-300"
                                : "bg-blue-600 text-white hover:bg-blue-700"
                            }`}
                          >
                            {isListening ? (
                              <>
                                <Loader2 className="h-5 w-5 animate-spin" />
                                Listening...
                              </>
                            ) : (
                              <>
                                <Mic className="h-5 w-5" />
                                Speak Command
                              </>
                            )}
                          </button>
              
                          {/* Message Display */}
                          <div className="mt-3 p-3 bg-blue-50 rounded flex items-center gap-3">
                            <Volume2 className="h-5 w-5 text-blue-600 flex-shrink-0" />
                            <p className="text-gray-800">{message}</p>
                            <button 
                              onClick={() => setShowTextInput(!showTextInput)}
                              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                            >
                              {showTextInput ? 'Hide text input' : 'Type instead of speak'}
                            </button>
                          </div>
                          
                          {showTextInput && (  
            <div className="flex gap-2 mt-3">
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                placeholder="Type your command here..."
                className="flex-1 border rounded px-3 py-2 text-black focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    processCommand(command);
                    setCommand('');
                  }
                  if (e.key === ' ') {
                    e.preventDefault(); 
                    e.stopPropagation();
                    
                    setCommand(prev => prev + ' ');
                  }
                }}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
              />
              <button
                onClick={() => {
                  processCommand(command);
                  setCommand('');
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                OK
              </button>
            </div>
          )}
                        </div>
              
                        {/* Command Display */}
                        {command && (
                          <div className="px-4 py-2 bg-gray-100 border-b">
                            <p className="text-sm">
                              <span className="text-gray-500">Recognized: </span>
                              <span className="font-medium text-blue-800">{command}</span>
                            </p>
                          </div>
                        )}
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