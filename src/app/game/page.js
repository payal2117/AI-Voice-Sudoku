"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Mic, Loader2, RefreshCw, Volume2, HelpCircle } from "lucide-react";

const SudokuBoard = () => {
  const router = useRouter();
  const [board, setBoard] = useState(Array(9).fill().map(() => Array(9).fill(0)));
  const [originalBoard, setOriginalBoard] = useState(Array(9).fill().map(() => Array(9).fill(0)));
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedCell, setSelectedCell] = useState(null);
  const [message, setMessage] = useState("Welcome to AI Voice Sudoku");
  const [difficulty, setDifficulty] = useState("medium");
  const [user, setUser] = useState(null);
  const [pendingPlacement, setPendingPlacement] = useState(null);
  const [command, setCommand] = useState("");
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [showTextInput, setShowTextInput] = useState(false);


  useEffect(() => {
    async function fetchUser() {
      setCheckingSession(true);
      try {
        const response = await fetch('/api/getUser', {
          credentials: 'include'
        });
        const data = await response.json();
        
        if (!data.success) {
          router.push('/');
          return;
        }
        
        setUser(data.user);
        setMessage(data.message || 'Welcome to the game!');
      } catch (error) {
        console.error('Error fetching user:', error);
        router.push('/');
      } finally {
        setCheckingSession(false);
        setLoading(false);
      }
    }
    
    fetchUser();
  }, [router]);

  useEffect(() => {
    if(checkingSession) return;
    if (user && user.email) {
      console.log(user);
      fetchBoard();
      speakResponse(message);
    } else {
      speakResponse("You are not logged in");
      router.push('/');
    }
  }, [user, checkingSession]); 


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

  const handleCellClick = (rowIndex, colIndex) => {
  // Don't allow editing of original/pre-filled cells
  if (originalBoard[rowIndex][colIndex] !== null) {
    setMessage(`This cell is pre-filled with ${originalBoard[rowIndex][colIndex]} and cannot be changed.`);
    speakResponse(`This cell is pre-filled with ${originalBoard[rowIndex][colIndex]} and cannot be changed.`);
    return;
  }
  
  setSelectedCell({ row: rowIndex, col: colIndex });
};

// Add this effect to handle keyboard input
useEffect(() => {
  const handleKeyDown = (e) => {
    if (!selectedCell) return;
    
    const { row, col } = selectedCell;
    
    // Handle number input (1-9)
    if (e.key >= '1' && e.key <= '9') {
      const value = parseInt(e.key);
      
      // Check if the move is valid
      if (isMoveValid(row, col, value)) {
        const newBoard = [...board];
        newBoard[row][col] = value;
        setBoard(newBoard);
        
        const msg = `Placed ${value} at row ${row + 1}, column ${col + 1}`;
        setMessage(msg);
        speakResponse(msg);
      }
    }
    
    // Handle backspace/delete to clear cell
    else if (e.key === 'Backspace' || e.key === 'Delete') {
      const newBoard = [...board];
      newBoard[row][col] = 0;
      setBoard(newBoard);
      
      const msg = `Cleared cell at row ${row + 1}, column ${col + 1}`;
      setMessage(msg);
      speakResponse(msg);
    }
    
    // Handle arrow keys for navigation
    else if (e.key === 'ArrowUp' && row > 0) {
      setSelectedCell({ row: row - 1, col });
    }
    else if (e.key === 'ArrowDown' && row < 8) {
      setSelectedCell({ row: row + 1, col });
    }
    else if (e.key === 'ArrowLeft' && col > 0) {
      setSelectedCell({ row, col: col - 1 });
    }
    else if (e.key === 'ArrowRight' && col < 8) {
      setSelectedCell({ row, col: col + 1 });
    }
  };
  
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [selectedCell, board, originalBoard]);

// Add this helper function to validate moves
const isMoveValid = (row, col, value) => {
  // Check row
  if (board[row].includes(value)) {
    const msg = `Row ${row + 1} already contains ${value}.`;
    setMessage(msg);
    speakResponse(msg);
    return false;
  }
  
  // Check column
  const columnValues = board.map(r => r[col]);
  if (columnValues.includes(value)) {
    const msg = `Column ${col + 1} already contains ${value}.`;
    setMessage(msg);
    speakResponse(msg);
    return false;
  }
  
  // Check subgrid
  const startRow = Math.floor(row / 3) * 3;
  const startCol = Math.floor(col / 3) * 3;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[startRow + i][startCol + j] === value) {
        const msg = `Subgrid already contains ${value}.`;
        setMessage(msg);
        speakResponse(msg);
        return false;
      }
    }
  }
  
  return true;
};

 
const isValidGroup = (group) => {
  const nums = group.filter((n) => n !== 0 && n !== null);
  return new Set(nums).size === nums.length && nums.length === 9;
};

const checkSolution = () => {
  // Check rows
  for (let row = 0; row < 9; row++) {
    if (!isValidGroup(board[row])) {
      const msg = `Row ${row + 1} is invalid.`;
      setMessage(msg);
      speakResponse(msg);
      return;
    }
  }

  // Check columns
  for (let col = 0; col < 9; col++) {
    const column = board.map((row) => row[col]);
    if (!isValidGroup(column)) {
      const msg = `Column ${col + 1} is invalid.`;
      setMessage(msg);
      speakResponse(msg);
      return;
    }
  }

  // Check subgrids
  for (let boxRow = 0; boxRow < 3; boxRow++) {
    for (let boxCol = 0; boxCol < 3; boxCol++) {
      const subgrid = [];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          subgrid.push(board[boxRow * 3 + i][boxCol * 3 + j]);
        }
      }
      if (!isValidGroup(subgrid)) {
        const msg = `Subgrid starting at row ${boxRow * 3 + 1}, column ${boxCol * 3 + 1} is invalid.`;
        setMessage(msg);
        speakResponse(msg);
        return;
      }
    }
  }

  const msg = "Congratulations! Your solution looks correct.";
  setMessage(msg);
  speakResponse(msg);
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
        console.log("Server response:", data);

        // Parse the processed field if it exists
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

        // Handle empty or null responses
        if (Object.keys(parsedCommand).length === 0 || 
            (parsedCommand.command_type === null && parsedCommand.action === null)) {
            setMessage("Sorry, I didn't understand that command. Try something like 'read row 3' or 'place 5 in row 2 column 4'.");
            speakResponse("Sorry, I didn't understand that command. Try being more specific.");
            return;
        }

        
        if (parsedCommand.command_type === 'read') {
            // Row reading
            if (parsedCommand.target === 'row' && parsedCommand.index) {
                const rowIndex = parsedCommand.index - 1; // Convert to 0-based
                const row = board[rowIndex];
                const rowText = parsedCommand.message || 
                    `Row ${parsedCommand.index} contains: ${row
                        .map((val, colIndex) => val !== null ? `${val} in column ${colIndex + 1}` : null)
                        .filter(Boolean)
                        .join(', ')}`;
                setMessage(rowText);
                speakResponse(rowText);
            }
            // Column reading
            else if (parsedCommand.target === 'column' && parsedCommand.index) {
                const colIndex = parsedCommand.index - 1; // Convert to 0-based
                const column = board.map(row => row[colIndex]);
                const colText = parsedCommand.message || 
                    (column.some(val => val !== null) 
                        ? `Column ${parsedCommand.index} contains: ${column
                            .map((val, rowIndex) => val !== null ? `${val} in row ${rowIndex + 1}` : null)
                            .filter(Boolean)
                            .join(', ')}`
                        : `Column ${parsedCommand.index} is empty`);
                setMessage(colText);
                speakResponse(colText);
            }
            // Cell reading
            else if (parsedCommand.target === 'cell' && parsedCommand.row && parsedCommand.column) {
                const rowIndex = parsedCommand.row - 1; // Convert to 0-based
                const colIndex = parsedCommand.column - 1; // Convert to 0-based
                const cellValue = board[rowIndex][colIndex];
                const cellText = parsedCommand.message || 
                    (cellValue !== null 
                        ? `Cell at row ${parsedCommand.row}, column ${parsedCommand.column} contains ${cellValue}`
                        : `Cell at row ${parsedCommand.row}, column ${parsedCommand.column} is empty`);
                setMessage(cellText);
                speakResponse(cellText);
            }
            // Entire board reading
            else if (parsedCommand.target === 'board') {
                const boardText = parsedCommand.message || 
                    "Current board state:\n" + 
                    board.map((row, rowIndex) => 
                        `Row ${rowIndex + 1}: ` + 
                        row.map(val => val !== null ? val : ' ').join(' | ')
                    ).join('\n');
                setMessage(boardText);
                speakResponse(boardText);
            }
            // Subgrid reading (3x3 boxes)
            else if (parsedCommand.target === 'subgrid' && parsedCommand.index) {
                const subgridIndex = parsedCommand.index - 1; // Convert to 0-based
                const startRow = Math.floor(subgridIndex / 3) * 3;
                const startCol = (subgridIndex % 3) * 3;
                let subgridValues = [];
                
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 3; j++) {
                        const val = board[startRow + i][startCol + j];
                        if (val !== null) {
                            subgridValues.push(`${val} at row ${startRow + i + 1} column ${startCol + j + 1}`);
                        }
                    }
                }
                
                const subgridText = parsedCommand.message || 
                    (subgridValues.length > 0
                        ? `Subgrid ${parsedCommand.index} contains: ${subgridValues.join(', ')}`
                        : `Subgrid ${parsedCommand.index} is empty`);
                setMessage(subgridText);
                speakResponse(subgridText);
            }
            else if (parsedCommand.message) {
                setMessage(parsedCommand.message);
                speakResponse(parsedCommand.message);
            }
            return;
       }else if (parsedCommand.command_type === 'game') {
            if (parsedCommand.action === 'new game') {
                const newDifficulty = parsedCommand.parameters.difficulty.toLowerCase() || difficulty;
                await startNewGame(newDifficulty);
                const msg = `New game started with ${newDifficulty} difficulty`;
                setMessage(msg);
                speakResponse(msg);
                return;
            }
            else if (parsedCommand.action === 'change_difficulty' && parsedCommand.parameters.difficulty) {
                const newDifficulty = parsedCommand.parameters.difficulty.toLowerCase() || difficulty;
                setDifficulty(newDifficulty);
                const msg = `Difficulty changed to ${newDifficulty}. New game started with ${newDifficulty} difficulty`;
                await startNewGame(newDifficulty);
                setMessage(msg);
                speakResponse(msg);
                return;
            } 
            else if (parsedCommand.action === 'check solution') {
                const msg = "Checking your solution...";
                setMessage(msg);
                speakResponse(msg);
                await submitSolution();
                return;
            }
            else if (parsedCommand.action === 'submit solution') {
                await submitSolution();
                return;
            }
            else if (parsedCommand.action === 'place') {
                const value = parseInt(parsedCommand.parameters.value);
                const row = parseInt(parsedCommand.parameters.row) - 1;
                const col = parseInt(parsedCommand.parameters.column) - 1;

                if (row < 0 || row > 8 || col < 0 || col > 8) {
                    const msg = "Invalid position. Rows and columns must be between 1 and 9.";
                    setMessage(msg);
                    speakResponse(msg);
                    return;
                }

                if (value < 1 || value > 9) {
                    const msg = "Invalid value. Please use a number between 1 and 9.";
                    setMessage(msg);
                    speakResponse(msg);
                    return;
                }

                if (originalBoard[row][col] !== null) {
                    const msg = `This cell is pre-filled with ${originalBoard[row][col]} and cannot be changed.`;
                    setMessage(msg);
                    speakResponse(msg);
                    return;
                }

                // Check for duplicates in row
                if (board[row].includes(value)) {
                    const msg = `Row ${row + 1} already contains ${value}.`;
                    setMessage(msg);
                    speakResponse(msg);
                    return;
                }

      
                const columnValues = board.map(r => r[col]);
                if (columnValues.includes(value)) {
                    const msg = `Column ${col + 1} already contains ${value}.`;
                    setMessage(msg);
                    speakResponse(msg);
                    return;
                }

                // Check for duplicates in subgrid
                const startRow = Math.floor(row / 3) * 3;
                const startCol = Math.floor(col / 3) * 3;
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 3; j++) {
                        if (board[startRow + i][startCol + j] === value) {
                            const msg = `Subgrid already contains ${value}.`;
                            setMessage(msg);
                            speakResponse(msg);
                            return;
                        }
                    }
                }

               if (board[row][col] !== null && board[row][col] !== 0) {
                    const msg = `This cell already contains ${board[row][col]}. Do you want to replace it with ${value}? Please say yes or no.`;
                    setPendingPlacement({ value, row, col });
                    setMessage(msg);
                    speakResponse(msg);
                    return;
                }
                const newBoard = [...board];
                newBoard[row][col] = value;
                setBoard(newBoard);

                const msg = parsedCommand.message || `Placed ${value} at row ${row + 1}, column ${col + 1}`;
                setMessage(msg);
                speakResponse(msg);
                return;
            }
            else if (parsedCommand.action === 'remove') {
                const row = parseInt(parsedCommand.parameters.row) - 1;
                const col = parseInt(parsedCommand.parameters.column) - 1;

                // Validate position
                if (row < 0 || row > 8 || col < 0 || col > 8) {
                  const msg = "Invalid position. Rows and columns must be between 1 and 9.";
                  setMessage(msg);
                  speakResponse(msg);
                  return;
                }

                // Prevent modification of system-given cells
                if (originalBoard[row][col] !== null) {
                  const msg = `This cell is initially pre-filled with ${originalBoard[row][col]} and cannot be removed or modified.`;
                  setMessage(msg);
                  speakResponse(msg);
                  return;
                }

                // Check if the cell is already empty
                if (board[row][col] === 0 || board[row][col] === null) {
                  const msg = `Cell at row ${row + 1}, column ${col + 1} is already empty.`;
                  setMessage(msg);
                  speakResponse(msg);
                  return;
                }

                // Perform removal
                const newBoard = [...board];
                newBoard[row][col] = null;
                setBoard(newBoard);

                const msg = parsedCommand.message || `Removed value from row ${row + 1}, column ${col + 1}`;
                setMessage(msg);
                speakResponse(msg);
                return;
              }
        } else if (parsedCommand.command_type === 'help') {
          handleHelpCommand();
        } else if (parsedCommand.command_type === 'auth') {
          handleAuthCommand(parsedCommand);
        } else if (parsedCommand.command_type === 'navigation') {
          if(parsedCommand.destination === 'leaderboard'){
            router.push('/leaderboard');
          }
        }
        
        if (parsedCommand.command_type === 'confirmation' && pendingPlacement) {
            const { value, row, col } = pendingPlacement;

            if (parsedCommand.confirmation === 'yes') {
                const newBoard = [...board];
                newBoard[row][col] = value;
                setBoard(newBoard);
                setPendingPlacement(null);

                const msg = `Okay, replaced the cell with ${value}.`;
                setMessage(msg);
                speakResponse(msg);
            } else if (parsedCommand.confirmation === 'no') {
                setPendingPlacement(null);
                const msg = "Okay, the cell was not changed.";
                setMessage(msg);
                speakResponse(msg);
            }
            return;
        }

        // Handle other command types or fallback
        if (data.response) {
            setMessage(data.response);
            speakResponse(data.response);
        } else if (parsedCommand.message) {
            setMessage(parsedCommand.message);
            speakResponse(parsedCommand.message);
        } else {
            setMessage("Command processed");
        }

        // Refresh the board after any commands that might change it
        await fetchBoard();

    } catch (error) {
        console.error("Error processing command:", error);
        setMessage("Error connecting to server");
        speakResponse("Sorry, I'm having trouble connecting to the server.");
    }
};

  const stopListening = () => {
    setIsListening(false);
    setMessage("Stopped listening");
    speakResponse("Stopped listening");
  };

   const handleHelpCommand = () => {
    const helpText = "Available commands: " +
      "'place number in row column', " +
      "'new game', " +
      "'hint', " +
      "'read board', " +
      "'read row number', " +
      "'read column number', " +
      "'read cell row column', " +
      "'change difficulty', " +
      "'what are my points', " +
      "'check solution', " +
      "'leaderboard', " +
      "'logout'";
    setMessage(helpText);
    speakResponse(helpText);
  };

  const handleAuthCommand = async (command) => {
    if (command.action === "login") {
      setUser(command.username);
      setMessage(`Welcome ${command.username}`);
      speakResponse(`Welcome ${command.username}`);
    } else if (command.action === "logout") {
      setUser(null);
      setMessage("You are logged out");
      speakResponse("You are logged out. Returning to home page.");
      setTimeout(() => router.push("/"), 2000);
    } else if (command.action === "register") {
      setUser(command.username);
      setMessage(`Account created for ${command.username}`);
      speakResponse(`Account created for ${command.username}. You are now logged in.`);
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

      console.log(data)
      
      if (data.correct) {
        // Get points earned from the solution
        const pointsEarned = data.points;
        
        // Update user's points in the database
        try {
          const updateResponse = await fetch("/api/updatePoints", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              points: pointsEarned,
            }),
            credentials: 'include' // Include cookies in the request
          });
          
          const updateResult = await updateResponse.json();
          
          if (updateResult.success) {
            setMessage(`Congratulations! Your solution is correct. You earned ${pointsEarned} points! `);
            speakResponse(`Congratulations! Your solution is correct. You earned ${pointsEarned} points!`);
          } else {
            setMessage(`Congratulations! Your solution is correct. You earned ${pointsEarned} points! But we couldn't update your total.`);
            speakResponse(`Congratulations! Your solution is correct. You earned ${pointsEarned} points! But we couldn't update your total.`);
            console.error("Failed to update points:", updateResult.error);
          }
        } catch (updateError) {
          console.error("Error updating points:", updateError);
          setMessage(`Congratulations! Your solution is correct. You earned ${pointsEarned} points! Points will be added to your account later.`);
          speakResponse(`Congratulations! Your solution is correct. You earned ${pointsEarned} points! Points will be added to your account later.`);
        }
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
    if (originalBoard[rowIndex][colIndex] !== null) {
      return "bg-gray-400"; 
    }
    if (value !== null) {
      return "bg-blue-100"; 
    }
    return "bg-white"; 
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
              onClick={() => checkSolution()}
              className="bg-purple-600 text-white px-3 py-2 rounded hover:bg-purple-700 flex items-center gap-1"
            >
              Check Solution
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
        <div className="p-4 bg-blue-50 flex flex-col gap-3 border-b">
          <div className="flex items-center gap-3">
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
          <div className="flex gap-2 mt-2">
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
                  e.stopPropagation();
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

        {/* Help Section */}
        {showHelp && (
          <div className="p-4 bg-yellow-50 border-b">
            <h3 className="font-medium text-black mb-2">Voice Commands:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm">              
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">&quot;Place 5 in row 3 column 7&quot;</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">&quot;Give me a hint&quot;</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">&quot;Read the board&quot;</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">&quot;Start a new game&quot;</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">&quot;Change difficulty to hard&quot;</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                <span className="text-black px-2 py-1 rounded text-opacity-100 bg-opacity-100">&quot;Explain the rules&quot;</span>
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
                      ${selectedCell?.row === rowIndex && selectedCell?.col === colIndex ? "ring-2 ring-blue-500" : ""}
                      text-lg
                      cursor-pointer
                    `}
                     onClick={() => handleCellClick(rowIndex, colIndex)}
                    tabIndex={0}
                  >
                    {cell !== 0 ? cell : ""}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 text-center text-sm text-gray-500 border-t">          <p>AI Voice Sudoku - For visually impaired users and language learners</p>
          <p className="mt-1">Say &quot;explain rules&quot; for instructions on how to play</p>
        </div>
      </div>
    </div>
  );
};

export default SudokuBoard;