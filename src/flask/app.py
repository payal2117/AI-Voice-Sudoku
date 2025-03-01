from flask import Flask, request, jsonify
from flask_cors import CORS
from voice_engine import VoiceSudokuEngine
import copy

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
    
    current_board = engine.current_board
    
    original_board = copy.deepcopy(current_board)
    
    for i in range(9):
        for j in range(9):
            
            
            if original_board[i][j] != 0 and (i + j) % 3 == 0:
                original_board[i][j] = 0
    
    
    return jsonify({
        "board": current_board,
        "original": original_board,
        "difficulty": "medium"  
    })

@app.route('/api/new_game', methods=['POST'])
def new_game():
    data = request.get_json()
    difficulty = data.get('difficulty', 'medium')
    
    engine.game = engine.new_game()  
    engine.current_board = engine.current_board
    
    original_board = copy.deepcopy(engine.current_board)
    
    return jsonify({
        "board": engine.current_board,
        "original": original_board,
        "difficulty": difficulty
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)