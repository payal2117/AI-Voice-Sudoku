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
from dotenv import load_dotenv

root_dir = pathlib.Path(__file__).parent.parent.parent
load_dotenv(os.path.join(root_dir, '.env.local'))
GEMINI_API_KEY = "AIzaSyDqqQhZZt4PkstxS_t7noqcwxUZVOV2gKc"

genai.configure(api_key=os.getenv(GEMINI_API_KEY))

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")

class VoiceSudokuEngine:
    def __init__(self):
        logging.info("Initializing VoiceSudokuEngine...")
        
        self.recognizer = sr.Recognizer()
        self.speaker = pyttsx3.init()
        self.speaker_lock = threading.Lock() 
        
        self.game = Sudoku(3)  
        self.current_board = self.game.board

        self.original_board = copy.deepcopy(self.game.board)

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
        
        If it's another command like 'new game', 'solve', 'hint', or 'read board', identify that.
        
        Return JSON format: {{"command_type": "placement", "row": X, "column": Y, "value": Z}} 
        or {{"command_type": "action", "action": "ACTION_NAME"}}
        """
        
        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"Error processing command with Gemini API: {e}")
            return json.dumps({"command_type": "error", "message": "Failed to process command."})
    
    def speak(self, text):
        logging.info(f"Speaking: {text}")
        """Convert text to speech"""
        print(f"Speaking: {text}")
        with self.speaker_lock: 
            self.speaker.say(text)
            self.speaker.runAndWait()
    
    def new_game(self, difficulty='medium'):
        """Create a new Sudoku game with specified difficulty"""
        try:
            difficulty_level = 2  # Default medium
            if difficulty == 'easy':
                difficulty_level = 1
            elif difficulty == 'hard':
                difficulty_level = 3
            elif difficulty == 'expert':
                difficulty_level = 4
            
            logging.info(f"Starting new game with difficulty: {difficulty} (level: {difficulty_level})")
            
            # Initialize a 9x9 Sudoku board
            self.game = Sudoku(3).difficulty(difficulty_level)  # 3x3 grid, but internally 9x9
            self.current_board = self.game.board
            self.original_board = copy.deepcopy(self.game.board)
            
            # Log the generated board
            logging.info(f"Generated Board: {self.current_board}")
            
            # Ensure the board is 9x9
            if len(self.current_board) != 9 or any(len(row) != 9 for row in self.current_board):
                raise ValueError("Invalid board dimensions")
            
            # Announce the new game with difficulty
            self.speak(f"New game started with {difficulty} difficulty.")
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
            
            elif command.get('command_type') == 'action':
                action = command.get('action')
                if action == 'new game':
                    return self.new_game()
                elif action == 'solve':
                    return "Solving the board is not implemented yet."
                elif action == 'hint':
                    return "Hint functionality is not implemented yet."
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