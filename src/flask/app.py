from flask import Flask, request, jsonify
from flask_cors import CORS
from voice_engine import VoiceSudokuEngine
import copy
import logging

app = Flask(__name__)
CORS(app)

engine = VoiceSudokuEngine()


@app.route('/api/listen', methods=['POST'])
def listen():
    command = engine.listen_command()
    return jsonify({"command": command})

@app.route('/api/process', methods=['POST'])
def process():
    data = request.get_json()
    command = data.get('command', '')
    processed = engine.process_command(command)
    return jsonify({"processed": processed})

@app.route('/api/speak', methods=['POST'])
def speak():
    data = request.get_json()
    print(data)
    text = data.get('text', '')
    engine.speak(text)
    return jsonify({"status": "success"})

@app.route('/api/board', methods=['GET'])
def get_board():
    try:
        current_board = engine.current_board
        original_board = copy.deepcopy(engine.original_board)
        
        # Ensure the board is 9x9
        if len(current_board) != 9 or any(len(row) != 9 for row in current_board):
            return jsonify({"error": "Invalid board dimensions"}), 500
        
        return jsonify({
            "board": current_board,
            "original": original_board,
            "difficulty": engine.current_difficulty
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
    
@app.route('/api/hint', methods=['POST'])
def get_hint():
    data = request.get_json()
    board = data.get('board')
    original = data.get('original')
    difficulty = data.get('difficulty', 'medium')
    
    engine.current_board = board
    engine.original_board = original
    engine.current_difficulty = difficulty
    
    hint_data = engine.get_hint()
    
    return jsonify(hint_data)

@app.route('/api/new_game', methods=['POST'])
def new_game():
    data = request.get_json()
    difficulty = data.get('difficulty', 'medium')
    
    try:
        # Initialize a new game
        response = engine.new_game(difficulty)
        
        # Log the board data
        logging.info(f"Current Board: {engine.current_board}")
        logging.info(f"Original Board: {engine.original_board}")
        
        # Ensure the board is 9x9
        if len(engine.current_board) != 9 or any(len(row) != 9 for row in engine.current_board):
            logging.error("Invalid board dimensions")
            return jsonify({"error": "Invalid board dimensions"}), 500
        
        return jsonify({
            "board": engine.current_board,
            "original": engine.original_board,
            "difficulty": difficulty,
            "response": response  # Include the response message
        })
    except Exception as e:
        logging.error(f"Error in new_game: {e}")
        return jsonify({"error": str(e)}), 500
       
@app.route('/api/submit_board', methods=['POST'])
def submit_board():
    data = request.get_json()
    submitted_board = data.get('board')
    difficulty = data.get('difficulty', 'medium')
    
    try:
        # Check if the board is valid
        if not submitted_board or len(submitted_board) != 9 or any(len(row) != 9 for row in submitted_board):
            return jsonify({"error": "Invalid board dimensions", "correct": False}), 400
            
        # Check if the solution is correct
        is_correct = check_board_solution(submitted_board)
        
        if is_correct:
            # Calculate points based on difficulty
            points = calculate_points(difficulty)
            
            logging.info(f"User completed {difficulty} sudoku and earned {points} points")
            
            return jsonify({
                "correct": True,
                "points": points,
                "message": f"Congratulations! You earned {points} points!"
            })
        else:
            return jsonify({
                "correct": False,
                "message": "Your solution contains errors."
            })
            
    except Exception as e:
        logging.error(f"Error in submit_board: {e}")
        return jsonify({"error": str(e), "correct": False}), 500
       
@app.route('/api/change_difficulty', methods=['POST'])
def change_difficulty():
    data = request.get_json()
    difficulty = data.get('difficulty', 'medium')
    
    try:
        # Validate the difficulty level
        if difficulty not in ['easy', 'medium', 'hard', 'expert']:
            return jsonify({"error": "Invalid difficulty level"}), 400
        
        # Generate a new board using the _generate_sudoku_board function directly
        engine.game = engine._generate_sudoku_board(difficulty)
        engine.current_board = engine.game.board
        engine.original_board = copy.deepcopy(engine.game.board)
        
        # Update the current difficulty setting
        engine.current_difficulty = difficulty
        
        logging.info(f"Changed difficulty to {difficulty} and generated new board")
        
        # Return success response with the new board and difficulty
        return jsonify({
            "status": "success",
            "board": engine.current_board,
            "original": engine.original_board,
            "difficulty": difficulty,
            "message": f"Changed to {difficulty} difficulty with a new game board"
        })
    except Exception as e:
        logging.error(f"Error changing difficulty: {e}")
        return jsonify({"error": str(e)}), 500

def check_board_solution(board):
    """Check if the Sudoku board solution is correct"""
    # Check rows
    for row in board:
        if sorted(row) != list(range(1, 10)):
            return False
            
    # Check columns
    for col in range(9):
        column = [board[row][col] for row in range(9)]
        if sorted(column) != list(range(1, 10)):
            return False
            
    # Check 3x3 boxes
    for box_row in range(0, 9, 3):
        for box_col in range(0, 9, 3):
            # Get all numbers in the 3x3 box
            box = []
            for r in range(box_row, box_row + 3):
                for c in range(box_col, box_col + 3):
                    box.append(board[r][c])
            if sorted(box) != list(range(1, 10)):
                return False
                
    return True
    
def calculate_points(difficulty):
    """Calculate points based on difficulty level"""
    points_map = {
        "easy": 100,
        "medium": 200,
        "hard": 300,
        "expert": 500
    }
    return points_map.get(difficulty, 100)  # Default to 100 if difficulty not found

if __name__ == "__main__":
    app.run(debug=True, port=5000)