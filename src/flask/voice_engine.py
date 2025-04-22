import copy
import speech_recognition as sr
import pyttsx3
import google.generativeai as genai
from sudoku import Sudoku
import pathlib
import os
import threading
import json
import logging
import random
from dotenv import load_dotenv

root_dir = pathlib.Path(__file__).parent.parent.parent
load_dotenv(os.path.join(root_dir, '.env.local'))
GEMINI_API_KEY = "AIzaSyDqqQhZZt4PkstxS_t7noqcwxUZVOV2gKc"

genai.configure(api_key=os.getenv(GEMINI_API_KEY))

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

# Use a function to create new pyttsx3 engine instances
def create_speech_engine():
    """Factory function to create a fresh pyttsx3 engine instance."""
    try:
        engine = pyttsx3.init()
        return engine
    except Exception as e:
        logging.error(f"Error creating speech engine: {e}")
        return None

class VoiceSudokuEngine:
    def __init__(self):
        logging.info("Initializing VoiceSudokuEngine...")
        
        self.recognizer = sr.Recognizer()
        self.speaker_lock = threading.Lock() 
        
        # Improved initialization with proper difficulty
        self.game = self._generate_sudoku_board("medium")
        self.current_board = self.game.board
        self.original_board = copy.deepcopy(self.game.board)
        
        # Store the current difficulty setting
        self.current_difficulty = "medium"

        generation_config = {
            "temperature": 0.9,
            "top_p": 0.95,
            "top_k": 40,
            "max_output_tokens": 1024,
            "response_mime_type": "text/plain",
        }
        
        self.model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            generation_config=generation_config,
        )

        self.chat_session = self.model.start_chat(history=[])
    
    def _generate_sudoku_board(self, difficulty):
        """Generate a Sudoku board based on difficulty level"""
        # Map string difficulty to numeric difficulty level
        difficulty_mapping = {
            'easy': 0.3,     # More cells filled (easier)
            'medium': 0.5,   # Medium difficulty
            'hard': 0.7,     # Fewer cells filled (harder)
            'expert': 0.85   # Very few cells filled (expert)
        }
        
        # Get difficulty value or default to medium
        difficulty_value = difficulty_mapping.get(difficulty.lower(), 0.5)
        
        try:
            # Generate a complete solution first
            puzzle = Sudoku(3, 3)  # 3x3 grid (9x9 board)
            puzzle = puzzle.solve()  # Get a completely solved board
            
            # Now create a puzzle with the appropriate difficulty by removing cells
            cells_to_empty = int(81 * difficulty_value)  # Higher difficulty = more empty cells
            
            # Create a list of all cell positions
            all_positions = [(r, c) for r in range(9) for c in range(9)]
            # Shuffle the positions to randomly select cells to empty
            random.shuffle(all_positions)
            
            # Create a new board based on the solved puzzle
            board_array = copy.deepcopy(puzzle.board)
            
            # Empty the selected cells
            for i in range(min(cells_to_empty, len(all_positions))):
                r, c = all_positions[i]
                board_array[r][c] = 0
                
            # Create a new Sudoku object with our custom board
            new_puzzle = Sudoku(3, 3, board=board_array)
            
            logging.info(f"Generated {difficulty} board with {cells_to_empty} empty cells")
            return new_puzzle
            
        except Exception as e:
            logging.error(f"Error generating Sudoku board: {e}")
            # Fallback to the default board generation if custom generation fails
            return Sudoku(3, 3).difficulty(2)  # Default to medium difficulty
    
    def listen_command(self):
        logging.info("Listening for command...")
        try:
            with sr.Microphone() as source:
                print("Listening...")
                self.recognizer.adjust_for_ambient_noise(source)
                audio = self.recognizer.listen(source)
                
                print("Processing speech...")
                text = self.recognizer.recognize_google(audio)
                print(f"Recognized: {text}")
                return text
        except sr.UnknownValueError:
            return "Sorry, I didn't understand that."
        except sr.RequestError:
            return "Speech service is unavailable."
    
    def process_command(self, command):
        """Process the voice command using Gemini API"""
        prompt = f"""
        I'm playing a voice-controlled Sudoku game. Parse this command for a Sudoku game: 
        "{command}"
        
        If it's a cell placement command, extract:
        1. Row number (1-9)
        2. Column number (1-9)
        3. Value to place (1-9)
        
        If it's a difficulty change command like 'change difficulty to easy', 'set difficulty to hard', etc., extract the difficulty.
        Valid difficulties are: easy, medium, hard, expert.
        
        If it's another command like 'new game', 'solve', 'hint', 'check solution', or 'read board', identify that.
        
        Return JSON format:
        - For placement: {{"command_type": "placement", "row": X, "column": Y, "value": Z}}
        - For difficulty change: {{"command_type": "difficulty", "difficulty": "LEVEL"}}
        - For other actions: {{"command_type": "action", "action": "ACTION_NAME"}}
          Valid action names: "new game", "solve", "hint", "read board", "check solution", "explain rules"
        """
        
        try:
            response = self.model.generate_content(prompt)
            processed_text = response.text.strip()
            
            # Log the processed command
            logging.info(f"Command: '{command}', Processed: {processed_text}")
            
            # Validate that the response is valid JSON
            try:
                parsed_json = json.loads(processed_text)
                
                # Handle common variants of action commands
                if parsed_json.get('command_type') == 'action':
                    action = parsed_json.get('action', '').lower()
                    
                    # Map similar commands to standard ones
                    if any(term in action for term in ['hint', 'help', 'clue']):
                        parsed_json['action'] = 'hint'
                    elif any(term in action for term in ['solve', 'solution', 'complete']):
                        parsed_json['action'] = 'solve'
                    elif any(term in action for term in ['new', 'start', 'begin']):
                        parsed_json['action'] = 'new game'
                    elif any(term in action for term in ['read', 'tell', 'describe']):
                        parsed_json['action'] = 'read board'
                    elif any(term in action for term in ['check', 'verify', 'validate']):
                        parsed_json['action'] = 'check solution'
                    elif any(term in action for term in ['explain', 'rules', 'how to']):
                        parsed_json['action'] = 'explain rules'
                        
                    # Convert back to string
                    processed_text = json.dumps(parsed_json)
                    
            except json.JSONDecodeError:
                logging.error(f"Invalid JSON returned from Gemini API: {processed_text}")
                processed_text = json.dumps({"command_type": "error", "message": "Failed to parse command"})
                
            return processed_text
        except Exception as e:
            logging.error(f"Error processing command with Gemini API: {e}")
            return json.dumps({"command_type": "error", "message": "Failed to process command."})
    
    def speak(self, text):
        """Convert text to speech using a fresh engine instance for each request"""
        logging.info(f"Speaking: {text}")
        print(f"Speaking: {text}")
        
        # Use a separate thread for speech to prevent blocking
        def speak_worker():
            try:
                # Create a fresh engine instance for each speech request
                engine = create_speech_engine()
                if engine:
                    engine.say(text)
                    engine.runAndWait()
                    # Be sure to explicitly clean up
                    engine.stop()
                    del engine
                else:
                    print("Failed to create speech engine")
            except Exception as e:
                logging.error(f"Error in speak thread: {e}")
        
        # Use a separate thread to avoid blocking
        speech_thread = threading.Thread(target=speak_worker)
        speech_thread.daemon = True  # Allow the thread to exit when the main program exits
        speech_thread.start()
        speech_thread.join()  # Wait for the speech to complete
    
    def new_game(self, difficulty):
        """Create a new Sudoku game with specified difficulty"""
        try:
            # Validate the difficulty level
            if difficulty not in ['easy', 'medium', 'hard', 'expert']:
                logging.warning(f"Invalid difficulty '{difficulty}', defaulting to medium")
                difficulty = 'medium'
            
            logging.info(f"Starting new game with difficulty: {difficulty}")
            
            # Use our enhanced board generation method
            self.game = self._generate_sudoku_board(difficulty)
            self.current_board = self.game.board
            self.original_board = copy.deepcopy(self.game.board)
            
            # Update the current difficulty setting
            self.current_difficulty = difficulty
            
            # Log the generated board
            logging.info(f"Generated Board: {self.current_board}")
            
            # Ensure the board is 9x9
            if len(self.current_board) != 9 or any(len(row) != 9 for row in self.current_board):
                raise ValueError("Invalid board dimensions")
            
            # Return success message
            return f"New game started with {difficulty} difficulty."
        except Exception as e:
            logging.error(f"Error in new_game: {e}")
            return f"Failed to create new game: {str(e)}"
        
    def is_valid_move(self, row, col, value):
        """Check if placing a value at (row, col) is valid"""
        # Check row
        if value in self.current_board[row]:
            return False
        
        # Check column
        if value in [self.current_board[i][col] for i in range(9)]:
            return False
        
        # Check 3x3 box
        box_row, box_col = row // 3 * 3, col // 3 * 3
        for i in range(box_row, box_row + 3):
            for j in range(box_col, box_col + 3):
                if self.current_board[i][j] == value:
                    return False
        
        return True

    def update_game(self, command_data):
        """Update the game state based on processed command"""
        try:
            command = json.loads(command_data)
            
            if command.get('command_type') == 'placement':
                row = command.get('row')
                col = command.get('column')
                value = command.get('value')
                
                if not (1 <= row <= 9 and 1 <= col <= 9 and 1 <= value <= 9):
                    return "Invalid input. Row, column, and value must be between 1 and 9."
                
                row -= 1
                col -= 1
                
                if self.original_board[row][col] != 0:
                    return f"Can't modify position row {row+1}, column {col+1}. This is a fixed cell."
                
                if not self.is_valid_move(row, col, value):
                    return f"Invalid move. {value} cannot be placed at row {row+1}, column {col+1}."
                
                self.current_board[row][col] = value
                return f"Placed {value} at row {row+1}, column {col+1}."
            
            elif command.get('command_type') == 'difficulty':
                difficulty = command.get('difficulty', 'medium').lower()
                if difficulty not in ['easy', 'medium', 'hard', 'expert']:
                    return f"Invalid difficulty level: {difficulty}. Valid options are easy, medium, hard, and expert."
                
                # Store the current difficulty setting
                self.current_difficulty = difficulty
                
                # Don't start a new game, just acknowledge the difficulty change
                return f"Difficulty set to {difficulty}. Say 'new game' to start a game with this difficulty."
            
            elif command.get('command_type') == 'action':
                action = command.get('action')
                if action == 'new game':
                    # Use the stored difficulty setting
                    return self.new_game(self.current_difficulty)  
                elif action == 'solve':
                    return self.solve_board()
                elif action == 'hint':
                    return self.get_hint()
                elif action == 'read board':
                    return self.read_board_state()
                else:
                    return f"Unknown action: {action}"
            
            else:
                return "Invalid command type."
        except Exception as e:
            print(f"Error in update_game: {e}")
            return f"An error occurred: {str(e)}"
        
    def read_board_state(self):
        """Generate a verbal description of the current board state"""
        description = "Here's the current board state: "
        
        for row in range(9):
            description += f"Row {row + 1}: "
            row_values = []
            
            for col in range(9):
                value = self.current_board[row][col]
                if value != 0:
                    row_values.append(f"{value} in column {col + 1}")
                
            if row_values:
                description += ", ".join(row_values) + ". "
            else:
                description += "Empty. "
                
        description += "That's the current state of the board."
        return description
    
    def get_hint(self):
        """Provide a hint for the next move"""
        try:
            # Create a copy of the current board
            temp_board = copy.deepcopy(self.current_board)
            
            # Find empty cells (with value 0)
            empty_cells = []
            for row in range(9):
                for col in range(9):
                    if temp_board[row][col] == 0:
                        empty_cells.append((row, col))
            
            if not empty_cells:
                return "The board is already complete. No hint needed."
            
            # Select a random empty cell for the hint
            hint_row, hint_col = random.choice(empty_cells)
            
            # Try to solve the board to find the correct value
            solved_puzzle = Sudoku(3, 3, board=temp_board).solve()
            if solved_puzzle:
                correct_value = solved_puzzle.board[hint_row][hint_col]
                return f"Hint: You can place {correct_value} at row {hint_row + 1}, column {hint_col + 1}."
            else:
                return "I couldn't generate a hint for the current board state."
                
        except Exception as e:
            logging.error(f"Error generating hint: {e}")
            return "There was a problem generating a hint."
    
    def solve_board(self):
        """Solve the current board"""
        try:
            # Create a copy of the current board
            temp_board = copy.deepcopy(self.current_board)
            
            # Try to solve the board
            solved_puzzle = Sudoku(3, 3, board=temp_board).solve()
            
            if solved_puzzle:
                # Update the current board with the solution
                self.current_board = copy.deepcopy(solved_puzzle.board)
                return "Board solved successfully! Say 'read board' to hear the solution."
            else:
                return "The current board configuration has no valid solution."
        except Exception as e:
            logging.error(f"Error solving board: {e}")
            return "There was a problem solving the board."
    
    def run_game_loop(self):
        """Main game loop"""
        self.speak("Welcome to AI Voice Sudoku. Please give a command.")
        
        exit_commands = ["exit game", "quit", "exit", "stop"]
        
        while True:
            command = self.listen_command()
            if command.lower() in exit_commands:
                self.speak("Thank you for playing AI Voice Sudoku. Goodbye!")
                break
                
            processed_command = self.process_command(command)
            response = self.update_game(processed_command)
            self.speak(response)