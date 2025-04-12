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
        original_board = copy.deepcopy(current_board)
        
        # Ensure the board is 9x9
        if len(current_board) != 9 or any(len(row) != 9 for row in current_board):
            return jsonify({"error": "Invalid board dimensions"}), 500
        
        # Modify the original board as needed
        for i in range(9):
            for j in range(9):
                if original_board[i][j] != 0 and (i + j) % 3 == 0:
                    original_board[i][j] = 0
        
        return jsonify({
            "board": current_board,
            "original": original_board,
            "difficulty": "medium"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
    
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
       
if __name__ == "__main__":
    app.run(debug=True, port=5000)