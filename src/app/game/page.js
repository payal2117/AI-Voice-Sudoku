"use client";

import React, { useState, useEffect } from "react";
import { Mic, Loader2, RefreshCw, Volume2, HelpCircle } from "lucide-react";

const SudokuBoard = () => {
  const [board, setBoard] = useState(Array(9).fill().map(() => Array(9).fill(0)));
  const [originalBoard, setOriginalBoard] = useState(Array(9).fill().map(() => Array(9).fill(0)));
  const [isListening, setIsListening] = useState(false);
  const [message, setMessage] = useState("Welcome to AI Voice Sudoku");
  const [difficulty, setDifficulty] = useState("medium");
  const [command, setCommand] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    fetchBoard();
  }, []);

  const fetchBoard = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/board");
      const data = await response.json();
      if (data.board && data.original) {
        setBoard(data.board);
        setOriginalBoard(data.original);
        setDifficulty(data.difficulty || "medium");
      } else {
        throw new Error("Invalid board data");
      }
    } catch (error) {
      console.error("Error fetching board:", error);
      setMessage("Error connecting to server");
    }
  };

  // Start listening for voice commands
  const startListening = async () => {
    setIsListening(true);
    setMessage("Listening...");

    try {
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
      setMessage("Error connecting to server");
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
        },
        body: JSON.stringify({ command: commandText }),
      });
      const data = await response.json();
      
      // Parse the processed command to check what type it is
      if (data.processed) {
        try {
          const parsedCommand = JSON.parse(data.processed);
          console.log("Parsed command:", parsedCommand);
          
          if (parsedCommand.command_type === 'difficulty') {
            const newDifficulty = parsedCommand.difficulty.toLowerCase();
            console.log(`Changing difficulty to ${newDifficulty}`);
            
            // Update local state
            setDifficulty(newDifficulty);
            setMessage(`Difficulty changed to ${newDifficulty}. Say "new game" to start with this difficulty.`);
            
            // Notify backend about difficulty change
            await fetch("http://localhost:5000/api/change_difficulty", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ difficulty: newDifficulty }),
            });
            
            // Speak the confirmation
            speakResponse(`Difficulty changed to ${newDifficulty}. Say "new game" to start with this difficulty.`);
            return;
          }
          else if (parsedCommand.command_type === 'action' && parsedCommand.action === 'new game') {
            console.log("Starting new game with current difficulty:", difficulty);
            
            // Explicitly call startNewGame with the current difficulty
            await startNewGame(difficulty);
            
            // Update the message
            setMessage(`New game started with ${difficulty} difficulty`);
            return;
          }
        } catch (parseError) {
          console.error("Error parsing processed command:", parseError);
        }
      }

      // Default response processing
      if (data.status === "exit") {
        setMessage("Thanks for playing! Refresh the page to start again.");
      } else {
        setMessage(data.response || "Command processed");
        if (data.response) {
          speakResponse(data.response);
        }
        
        // Refresh the board after any commands that might change it
        await fetchBoard();
      }
    } catch (error) {
      console.error("Error processing command:", error);
      setMessage("Error connecting to server");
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

  // Check if the sudoku board is filled completely
  const isBoardComplete = () => {
    return board.every(row => row.every(cell => cell !== 0));
  };

  const submitSolution = async () => {
    // First check if the board is completely filled
    if (!isBoardComplete()) {
      setMessage("Please complete the board before submitting!");
      speakResponse("Please complete the board before submitting!");
      return;
    }
    
    try {
      setMessage("Checking your solution...");
      const response = await fetch("http://localhost:5000/api/submit_board", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          board: board,
          difficulty: difficulty
        }),
      });
      
      const data = await response.json();
      
      if (data.correct) {
        setMessage(`Congratulations! Your solution is correct. You earned ${data.points} points!`);
        speakResponse(`Congratulations! Your solution is correct. You earned ${data.points} points!`);
      } else {
        setMessage("Sorry, your solution contains errors. Keep trying!");
        speakResponse("Sorry, your solution contains errors. Keep trying!");
      }
    } catch (error) {
      console.error("Error submitting board:", error);
      setMessage("Error connecting to server");
    }
  };

  const validateBoard = (board) => {
    return Array.isArray(board) && board.length === 9 && board.every(row => Array.isArray(row) && row.length === 9);
  };
  
  const startNewGame = async (newDifficulty) => {
    try {
      const response = await fetch("http://localhost:5000/api/new_game", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ difficulty: newDifficulty || difficulty }),
      });
      const data = await response.json();
  
      // Check for an error in the response
      if (data.error) {
        throw new Error(data.error);
      }
  
      // Validate the board data
      if (data.board && data.original && validateBoard(data.board) && validateBoard(data.original)) {
        setBoard(data.board);
        setOriginalBoard(data.original);
        setDifficulty(data.difficulty);
        setMessage(`New game started with ${data.difficulty} difficulty`);
        speakResponse(`New game started with ${data.difficulty} difficulty`);  // Ensure this is called
      } else {
        throw new Error("Invalid board data");
      }
    } catch (error) {
      console.error("Error starting new game:", error);
      setMessage(error.message || "Error starting new game. Please try again.");
    }
  };

  // Get cell background color based on its state
  const getCellColor = (rowIndex, colIndex, value) => {
    if (originalBoard[rowIndex][colIndex] !== 0) {
      return "bg-gray-200"; // Prefilled cells
    }
    if (value !== 0) {
      return "bg-blue-100"; // User-filled cells
    }
    return "bg-white"; // Empty cells
  };

  // Get cell border styles
  const getCellBorder = (rowIndex, colIndex) => {
    let borderClasses = "border border-gray-300";

    // Thicker borders for 3x3 blocks
    if (rowIndex % 3 === 0 && rowIndex !== 0) {
      borderClasses += " border-t-2 border-t-gray-800";
    }
    if (colIndex % 3 === 0 && colIndex !== 0) {
      borderClasses += " border-l-2 border-l-gray-800";
    }

    // Thicker borders for outer edges
    if (rowIndex === 0) {
      borderClasses += " border-t-2 border-t-gray-800";
    }
    if (rowIndex === 8) {
      borderClasses += " border-b-2 border-b-gray-800";
    }
    if (colIndex === 0) {
      borderClasses += " border-l-2 border-l-gray-800";
    }
    if (colIndex === 8) {
      borderClasses += " border-r-2 border-r-gray-800";
    }

    return borderClasses;
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-blue-600 text-white p-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold">AI Voice Sudoku</h1>
            <button 
              onClick={() => window.location.href = '/leaderboard'} 
              className="bg-yellow-400 text-blue-800 px-3 py-2 rounded hover:bg-yellow-300 font-medium flex items-center gap-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 18L12 13L16 18"></path>
                <path d="M12 2L12 13"></path>
                <rect width="18" height="3" x="3" y="21" rx="1"></rect>
              </svg>
              Leaderboard
            </button>
          </div>
          <p className="text-center text-blue-100">Voice-controlled Sudoku for accessibility</p>
        </div>

        {/* Controls Section */}
        <div className="p-4 bg-gray-50 border-b flex flex-wrap gap-4 justify-between items-center">
          <button
            onClick={startListening}
            disabled={isListening}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium ${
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

          <div className="flex gap-2">
            <select
              value={difficulty}
              onChange={(e) => {
                const newDifficulty = e.target.value;
                setDifficulty(newDifficulty);
                startNewGame(newDifficulty);
              }}
              className="border rounded px-3 py-2 bg-white text-gray-800"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
              <option value="expert">Expert</option>
            </select>

            <button
              onClick={() => startNewGame(difficulty)}
              className="bg-green-600 text-white px-3 py-2 rounded hover:bg-green-700 flex items-center gap-1"
            >
              <RefreshCw className="h-4 w-4" />
              New Game
            </button>

            <button
              onClick={submitSolution}
              className="bg-blue-600 text-white px-3 py-2 rounded hover:bg-blue-700"
            >
              Submit Solution
            </button>

            <button
              onClick={() => setShowHelp(!showHelp)}
              className="bg-gray-200 text-gray-700 px-3 py-2 rounded hover:bg-gray-300"
            >
              <HelpCircle className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Message Display */}
        <div className="p-4 bg-blue-50 flex items-center gap-3 border-b">
          <Volume2 className="h-5 w-5 text-blue-600 flex-shrink-0" />
          <p className="text-gray-800">{message}</p>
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

        {/* Help Section */}
        {showHelp && (
          <div className="p-4 bg-yellow-50 border-b">
            <h3 className="font-medium text-black mb-2">Voice Commands:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">"Place 5 in row 3 column 7"</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">"Give me a hint"</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">"Read the board"</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">"Start a new game"</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">"Change difficulty to hard"</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">"Explain the rules"</span>
              </div>
            </div>
          </div>
        )}

        {/* Sudoku Board */}
        <div className="p-4 flex justify-center">
          <div className="inline-block bg-white border-2 border-gray-800">
            {board.map((row, rowIndex) => (
              <div key={`row-${rowIndex}`} className="flex">
                {row.map((cell, colIndex) => (
                  <div
                    key={`cell-${rowIndex}-${colIndex}`}
                    className={`
                      w-12 h-12 flex items-center justify-center
                      ${getCellColor(rowIndex, colIndex, cell)}
                      ${getCellBorder(rowIndex, colIndex)}
                      ${originalBoard[rowIndex][colIndex] !== 0 ? "font-bold text-gray-800" : "text-blue-600"}
                      text-lg
                    `}
                  >
                    {cell !== 0 ? cell : ""}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 text-center text-sm text-gray-500 border-t">
          <p>AI Voice Sudoku - For visually impaired users and language learners</p>
          <p className="mt-1">Say "explain rules" for instructions on how to play</p>
        </div>
      </div>
    </div>
  );
};

export default SudokuBoard;