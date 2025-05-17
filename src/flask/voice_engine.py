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
genai.configure(api_key=os.getenv('GEMINI_API_KEY'))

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


            print(puzzle)
            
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
            return Sudoku(3, 3).difficulty(2)  # Default to medium difficulty
    
    def listen_command(self):
        logging.info("Listening for command...")
        try:
            with sr.Microphone() as source:
                print("Listening...")
                self.recognizer.adjust_for_ambient_noise(source, duration=0.5)
                audio = self.recognizer.listen(source, timeout=5, phrase_time_limit=8)
                
                print("Processing speech...")
                text = self.recognizer.recognize_google(audio)
                print(f"Recognized: {text}")
                return text
        except sr.WaitTimeoutError:
            return "No speech detected. Please try again."
        except sr.UnknownValueError:
            return "Sorry, I didn't understand that."
        except sr.RequestError as e:
            return f"Could not request results from Google Speech Recognition service; {e}"
        except Exception as e:
            logging.error(f"Error in listen_command: {e}")
            return f"An error occurred: {str(e)}"
        
        
    def process_command(self, command):
        """Process a voice command using the AI model"""
        prompt = f"""
        I'm playing a voice-controlled Sudoku game. Parse this command: 
        "{command}"
        
        Possible command types:
        1. Authentication:
        - "login as [username]"
        - "register as [username]"
        - "logout"
        
        2. Game commands:
        - Cell placement: "place [value] in row [x] column [y]" or "place [value] in column [x] row [y]"
        - Navigation: "go to [leaderboard/game/home]"
        - Game control: "new game", "solve", "hint", "check solution", "submit solution"
        - Difficulty: "change difficulty to [easy/medium/hard/expert]"
        - Help: "read board", "explain rules", "what can i say"
        
        3. Leaderboard:
        - "show leaderboard"
        - "my rank"
        - "top players"
        
        4. Points and Status:
        - "what are my points"
        - "how am i doing"
        - "what's my score"
        
        5. Read commands:
        - "read row [1-9]"
        - "read column [1-9]"
        - "read cell row [1-9] column [1-9]"
        - "read board"
        
        6. Confirmation:
        - If the user says "yes", return:
            "command_type": "confirmation",
            "confirmation": "yes"
        
        - If the user says "no", return:
            "command_type": "confirmation",
            "confirmation": "no"
            
        7. For form field inputs:
        - When user provides credentials, return:
            "command_type": "form_field",
            "field": "[field_name]",
            "value": "[user_input]"
            
        - Supported field_names: "username", "email", "password", "confirm password"
        
        Return JSON with these possible fields:
        - command_type: "auth", "game", "navigation", "leaderboard", "help", "points", "read"
        - action: specific action being requested
        - target: for read commands ("row", "column", "cell", "board")
        - index: for row/column read commands (1-9)
        - row: for cell read commands (1-9)
        - column: for cell read commands (1-9)
        - parameters: any relevant parameters (row, column, value, etc.)
        - username: for auth commands
        - destination: for navigation
        - request: for information requests ("points", "condition", etc.)
        """
        
        try:
            response = self.model.generate_content(prompt)
            processed_text = response.text.strip()
            
            if processed_text.startswith('```json') and processed_text.endswith('```'):
                processed_text = processed_text[7:-3].strip() 
            elif processed_text.startswith('```') and processed_text.endswith('```'):
                processed_text = processed_text[3:-3].strip() 
            
            try:
                parsed_json = json.loads(processed_text)
                
                # Handle read commands
                if parsed_json.get('command_type') == 'read':
                    if parsed_json.get('target') == 'row' and parsed_json.get('index'):
                        row_index = int(parsed_json['index'])
                        if 1 <= row_index <= 9:
                            return json.dumps({
                                "command_type": "read",
                                "target": "row",
                                "index": row_index,
                                "message": self.read_row(row_index)
                            })
                    
                    elif parsed_json.get('target') == 'column' and parsed_json.get('index'):
                        col_index = int(parsed_json['index'])
                        if 1 <= col_index <= 9:
                            return json.dumps({
                                "command_type": "read",
                                "target": "column",
                                "index": col_index,
                                "message": self.read_column(col_index)
                            })
                    
                    elif parsed_json.get('target') == 'cell' and parsed_json.get('row') and parsed_json.get('column'):
                        row = int(parsed_json['row'])
                        col = int(parsed_json['column'])
                        if 1 <= row <= 9 and 1 <= col <= 9:
                            return json.dumps({
                                "command_type": "read",
                                "target": "cell",
                                "row": row,
                                "column": col,
                                "message": self.read_cell(row, col)
                            })
                    
                    elif parsed_json.get('target') == 'board':
                        return json.dumps({
                                "command_type": "read",
                                "target": "board",
                                "message": self.read_board_state()
                            })
                
                return processed_text
                
            except json.JSONDecodeError as e:
                logging.error(f"Invalid JSON returned from AI: {processed_text}. Error: {e}")
                return json.dumps({
                    "command_type": "error",
                    "message": "Failed to parse command",
                    "raw_response": processed_text
                })
                
        except Exception as e:
            logging.error(f"Error processing command with AI: {e}")
            return json.dumps({
                "command_type": "error",
                "message": "Failed to process command",
                "error": str(e)
            })
         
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
            
            # Read commands
            if command.get('command_type') == 'read':
                target = command.get('target')
                
                if target == 'row':
                    index = command.get('index', 1)
                    if 1 <= index <= 9:
                        return self.read_row(index - 1)
                    else:
                        return "Invalid row number. Please specify between 1 and 9."
                        
                elif target == 'column':
                    index = command.get('index', 1)
                    if 1 <= index <= 9:
                        return self.read_column(index - 1)
                    else:
                        return "Invalid column number. Please specify between 1 and 9."
                        
                elif target == 'cell':
                    row = command.get('row', 1)
                    col = command.get('column', 1)
                    if 1 <= row <= 9 and 1 <= col <= 9:
                        return self.read_cell(row - 1, col - 1)
                    else:
                        return "Invalid cell coordinates. Please specify between 1 and 9."
                        
                elif target == 'board':
                    return self.read_board_state()
                    
                else:
                    return "I don't understand what you want me to read."
            
            # Game commands
            elif command.get('command_type') == 'game':
                action = command.get('action')
                
                if action == 'check_solution':
                    return self.check_solution()
                    
                elif action == 'new_game':
                    difficulty = command.get('difficulty', self.current_difficulty)
                    return self.new_game(difficulty)
                    
                elif action == 'change_difficulty':
                    difficulty = command.get('difficulty', 'medium')
                    if difficulty not in ['easy', 'medium', 'hard', 'expert']:
                        return f"Invalid difficulty: {difficulty}. Please use easy, medium, hard, or expert."
                    self.current_difficulty = difficulty
                    return f"Difficulty changed to {difficulty}. Say 'start new game' to begin."
            
            # Help commands
            elif command.get('command_type') == 'help':
                topic = command.get('topic')
                if topic == 'rules':
                    return self.explain_rules()
                elif topic == 'commands':
                    return self.list_commands()
            
            # Leaderboard commands
            elif command.get('command_type') == 'leaderboard':
                return "Opening leaderboard..."
            
            # Auth commands
            elif command.get('command_type') == 'auth':
                if command.get('action') == 'logout':
                    return "You have been logged out."
            
            return "I didn't understand that command. Please try again."
            
        except Exception as e:
            logging.error(f"Error in update_game: {e}")
            return f"An error occurred: {str(e)}"
    
    def read_row(self, row_index):
        if row_index < 1 or row_index > len(self.current_board):
            return "Invalid row index."
        row = self.current_board[row_index - 1]
        values = [str(x) if x != 0 else "empty" for x in row]
        return f"Row {row_index} contains: " + ", ".join(values)
    

    def read_column(self, col_index):
        if col_index < 1 or col_index > 9:
            return "Invalid column index."
        column = [self.current_board[row][col_index - 1] for row in range(9)]
        values = [str(x) if x != 0 else "empty" for x in column]
        return f"Column {col_index} contains: " + ", ".join(values)

    def read_cell(self, row_index, col_index):
        value = self.current_board[row_index - 1][col_index - 1]
        cell_status = "pre-filled" if self.original_board[row_index][col_index] != 0 else "user-filled" if value != 0 else "empty"
        return f"Cell at row {row_index}, column {col_index} is {cell_status} with value {value if value != 0 else 'none'}"

    def explain_rules(self):
        """Explain the rules of Sudoku"""
        return """Sudoku rules:
        1. Fill the 9x9 grid with digits from 1 to 9
        2. Each row must contain all digits from 1 to 9 without repetition
        3. Each column must contain all digits from 1 to 9 without repetition
        4. Each 3x3 box must contain all digits from 1 to 9 without repetition
        5. The puzzle starts with some cells pre-filled that cannot be changed
        """

    def list_commands(self):
        """List available voice commands"""
        return """Available commands:
        
        Board Reading:
        - "read row [1-9]" (Read a specific row)
        - "read column [1-9]" (Read a specific column)
        - "read cell row [1-9] column [1-9]" (Read a specific cell)
        - "read board" (Read the entire board)
        
        Game Control:
        - "start new game with [easy/medium/hard/expert]"
        - "change difficulty to [easy/medium/hard/expert]"
        - "check solution" (Verify your current solution)
        
        Help:
        - "explain rules" (Hear the rules of Sudoku)
        - "what can i say" (List available commands)
        
        Navigation:
        - "show leaderboard"
        - "logout"
        """

    def check_solution(self):
        """Check if the current board is solved correctly"""
        if not self.is_board_complete():
            return "The board is not complete yet. Please fill all empty cells."
        
        if self.is_solution_correct():
            return "Congratulations! Your solution is correct!"
        else:
            errors = self.find_errors()
            if errors:
                return f"Your solution has {len(errors)} errors. Please check: {', '.join(errors[:3])}"
            return "Your solution contains errors. Please check your numbers."
            
    def find_errors(self):
        """Find errors in the current solution"""
        errors = []
        
        # Check rows
        for row in range(9):
            numbers = [n for n in self.current_board[row] if n != 0]
            if len(numbers) != len(set(numbers)):
                errors.append(f"row {row+1}")
        
        # Check columns
        for col in range(9):
            numbers = [self.current_board[row][col] for row in range(9) if self.current_board[row][col] != 0]
            if len(numbers) != len(set(numbers)):
                errors.append(f"column {col+1}")
        
        # Check 3x3 boxes
        for box_row in range(0, 9, 3):
            for box_col in range(0, 9, 3):
                numbers = []
                for r in range(box_row, box_row + 3):
                    for c in range(box_col, box_col + 3):
                        if self.current_board[r][c] != 0:
                            numbers.append(self.current_board[r][c])
                if len(numbers) != len(set(numbers)):
                    errors.append(f"box at row {box_row+1} column {box_col+1}")
        
        return errors
    
    def is_board_complete(self):
        """Check if all cells are filled"""
        return all(cell != 0 for row in self.current_board for cell in row)

    def is_solution_correct(self):
        """Check if the current board is a valid solution"""
        # Check rows
        for row in self.current_board:
            if sorted(row) != list(range(1, 10)):
                return False
                
        # Check columns
        for col in range(9):
            column = [self.current_board[row][col] for row in range(9)]
            if sorted(column) != list(range(1, 10)):
                return False
                
        # Check 3x3 boxes
        for box_row in range(0, 9, 3):
            for box_col in range(0, 9, 3):
                box = []
                for r in range(box_row, box_row + 3):
                    for c in range(box_col, box_col + 3):
                        box.append(self.current_board[r][c])
                if sorted(box) != list(range(1, 10)):
                    return False
                    
        return True
        
     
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
            
    def get_hint(self):
        """Provide an intelligent hint using Gemini AI with better fallback handling"""
        try:
            # First check if board is complete
            if self.is_board_complete():
                return {
                    "hint": "The board is already complete!",
                    "status": "complete"
                }

            # Check if board is valid (no conflicts)
            if not self.is_board_valid():
                conflicts = self.find_conflicts()
                return {
                    "hint": f"Your board has conflicts in {', '.join(conflicts[:3])}. Fix these first.",
                    "status": "conflict"
                }

            # Try AI hint first
            ai_hint = self.get_ai_hint()
            if ai_hint:
                return ai_hint

            # Fallback to basic algorithmic hint
            basic_hint = self.get_basic_hint()
            if basic_hint:
                return basic_hint

            # If all else fails
            return {
                "hint": "I can't find any obvious moves. Try looking for numbers that can only go in one cell in a row, column, or 3x3 box.",
                "status": "strategy"
            }

        except Exception as e:
            logging.error(f"Error in get_hint: {e}")
            return {
                "hint": "There was an error generating a hint. Please try again.",
                "status": "error"
            }

    def get_ai_hint(self):
        """Get hint from Gemini AI with better error handling"""
        try:
            board_str = self.board_to_string(self.current_board)
            original_str = self.board_to_string(self.original_board)

            prompt = f"""
            Analyze this Sudoku board and suggest the best next move:

            Current Board (0 = empty):
            {board_str}

            Original Pre-filled Cells (*):
            {original_str}

            Provide:
            1. Row, column and value for best next move
            2. Explanation of why this move is good
            3. Strategy being used
            4. Difficulty level of the move (beginner/intermediate/advanced)

            Return JSON with these fields:
            - row (1-9)
            - column (1-9)
            - value (1-9)
            - explanation
            - strategy
            - difficulty
            - alternatives (array of alternative moves)
            """
            
            response = self.model.generate_content(prompt)
            hint_text = response.text.strip()
            
            # Clean the response
            for wrapper in ['```json', '```']:
                if hint_text.startswith(wrapper) and hint_text.endswith(wrapper):
                    hint_text = hint_text[len(wrapper):-len(wrapper)].strip()

            hint_data = json.loads(hint_text)
            
            # Validate the hint
            row = hint_data.get('row', 1) - 1
            col = hint_data.get('column', 1) - 1
            value = hint_data.get('value', 1)
            
            if (0 <= row <= 8 and 0 <= col <= 8 and 1 <= value <= 9 and 
                self.current_board[row][col] == 0 and 
                self.is_valid_move(row, col, value)):
                
                explanation = hint_data.get('explanation', 'This is a good move.')
                strategy = hint_data.get('strategy', 'logical deduction')
                difficulty = hint_data.get('difficulty', 'intermediate')
                
                return {
                    "hint": f"AI Hint ({difficulty}): Place {value} at row {row+1}, column {col+1}. {explanation} (Strategy: {strategy})",
                    "row": row,
                    "col": col,
                    "value": value,
                    "status": "hint"
                }
                
        except Exception as e:
            logging.warning(f"AI hint failed, falling back to basic: {e}")
            return None

    def get_basic_hint(self):
        """Algorithmic hint finder with multiple strategies"""
        # Strategy 1: Find cells with only one possible value
        for row in range(9):
            for col in range(9):
                if self.current_board[row][col] == 0:
                    possible = self.get_possible_values(row, col)
                    if len(possible) == 1:
                        return {
                            "hint": f"Basic Hint: You must place {possible[0]} at row {row+1}, column {col+1} as it's the only possible number here.",
                            "row": row,
                            "col": col,
                            "value": possible[0],
                            "status": "hint"
                        }

        # Strategy 2: Find numbers that can only go in one place in a row/column/box
        hint = self.find_unique_candidate()
        if hint:
            return hint

        # Strategy 3: Find obvious pairs/triples
        hint = self.find_obvious_pairs()
        if hint:
            return hint

        return None

    def get_possible_values(self, row, col):
        """Get all possible values for a cell"""
        if self.current_board[row][col] != 0:
            return []
        
        used = set()
        # Check row
        used.update(self.current_board[row])
        # Check column
        used.update(self.current_board[r][col] for r in range(9))
        # Check box
        box_row, box_col = row // 3 * 3, col // 3 * 3
        used.update(
            self.current_board[box_row + i][box_col + j]
            for i in range(3) for j in range(3)
        )
        
        return [num for num in range(1, 10) if num not in used]

    def is_board_valid(self):
        """Check if current board has no conflicts"""
        # Check rows
        for row in self.current_board:
            nums = [n for n in row if n != 0]
            if len(nums) != len(set(nums)):
                return False
        
        # Check columns
        for col in range(9):
            nums = [self.current_board[row][col] for row in range(9) if self.current_board[row][col] != 0]
            if len(nums) != len(set(nums)):
                return False
        
        # Check boxes
        for box_row in range(0, 9, 3):
            for box_col in range(0, 9, 3):
                nums = [
                    self.current_board[box_row + i][box_col + j]
                    for i in range(3) for j in range(3)
                    if self.current_board[box_row + i][box_col + j] != 0
                ]
                if len(nums) != len(set(nums)):
                    return False
        return True