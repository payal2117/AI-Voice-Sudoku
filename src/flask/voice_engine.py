import copy
import speech_recognition as sr
import pyttsx3
import google.generativeai as genai
from sudoku import Sudoku
import pathlib
import os
from dotenv import load_dotenv
import threading
import json



root_dir = pathlib.Path(__file__).parent.parent.parent
load_dotenv(os.path.join(root_dir, '.env.local'))
GEMINI_API_KEY = os.getenv('GEMINI_API_KEY')

genai.configure(api_key=os.getenv(GEMINI_API_KEY))

class VoiceSudokuEngine:
    def __init__(self):
        
        self.recognizer = sr.Recognizer()
        
        
        # self.speaker = pyttsx3.init()
        # self.is_speaking = False
        
        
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
        
        response = self.model.generate_content(prompt)
        return response.text

    def speak(self, text):
        """Convert text to speech using a new engine instance each time"""
        print(f"Speaking: {text}")
        
        # Create a separate thread for text-to-speech with a new engine
        def speak_worker():
            try:
                # Create a fresh engine for each speech request
                temp_speaker = pyttsx3.init()
                temp_speaker.say(text)
                temp_speaker.runAndWait()
                # Explicitly delete the engine after use
                del temp_speaker
                print("Speech completed")
            except Exception as e:
                print(f"Error in speech engine: {e}")
        
        # Start speech in a separate thread
        speech_thread = threading.Thread(target=speak_worker)
        speech_thread.daemon = True
        speech_thread.start()
        
        # Return immediately
        return "Speaking in background"
    
    def new_game(self, difficulty='medium'):
        """Create a new Sudoku game with specified difficulty"""
        try:
            # Convert string difficulty to numeric value if needed
            difficulty_level = 2  # Default medium
            if difficulty == 'easy':
                difficulty_level = 1
            elif difficulty == 'hard':
                difficulty_level = 3
                
            # Create a new Sudoku game with the specified difficulty
            self.game = Sudoku(3, difficulty_level)  # 3x3 grid with specified difficulty
            self.current_board = self.game.board
            self.original_board = copy.deepcopy(self.game.board)
            
            # Return success message
            return "New game started with difficulty: " + difficulty
        except Exception as e:
            print(f"Error creating new game: {e}")
            return f"Failed to create new game: {str(e)}"
        
    def update_game(self, command_data):
        try:
                command = json.loads(command_data)
                
                if command.get('command_type') == 'placement':
                    # Your existing placement code is fine - no changes needed
                    row = command.get('row')
                    col = command.get('column')
                    value = command.get('value')
                    
                    if not (1 <= row <= 9 and 1 <= col <= 9 and 1 <= value <= 9):
                        return "Invalid input. Row, column, and value must be between 1 and 9."
                    
                    row -= 1
                    col -= 1
                    
                    if self.original_board[row][col] != 0:
                        return f"Can't modify position row {row+1}, column {col+1}. This is a fixed cell."
                        
                    self.current_board[row][col] = value
                    return f"Placed {value} at row {row+1}, column {col+1}."
                    
                elif command.get('command_type') == 'action':
                    action = command.get('action', '').lower()
                    
                    if action == 'new_game':
                        # CORRECTION: Call self.new_game() as a function, not an assignment
                        # Get difficulty parameter if available, otherwise use medium
                        difficulty = command.get('difficulty', 'medium')
                        result = self.new_game(difficulty)
                        return result
                        
                    elif action == 'solve':
                        return "Sorry, solve functionality is not implemented yet."
                        
                    elif action == 'hint':
                        return "Sorry, hints are not implemented yet."
                        
                    elif action == 'read_board':
                        return self.read_board_state()
                        
                    elif action == 'rules' or action == 'explain_rules':
                        return "Sudoku is a logic puzzle where you fill a 9x9 grid with digits 1 through 9. Each row, column, and 3x3 box must contain all digits without repetition."
                        
                    else:
                        return f"Unknown action: {action}"
                        
                else:
                    return "I couldn't understand that command. Please try again."
                    
        except json.JSONDecodeError:
                return "Failed to parse command. Please try again."
        except Exception as e:
                print(f"Error in update_game: {e}")
                return f"An error occurred: {str(e)}"

    def read_board_state(self):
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
        self.speak("Welcome to AI Voice Sudoku. Please give a command.")
        
        while True:
            command = self.listen_command()
            if command.lower() == "exit game":
                self.speak("Thank you for playing AI Voice Sudoku. Goodbye!")
                break
                
            processed_command = self.process_command(command)
            response = self.update_game(processed_command)
            self.speak(response)