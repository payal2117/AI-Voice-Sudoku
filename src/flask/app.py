from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from voice_engine import VoiceSudokuEngine
import copy

app = FastAPI()

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust this to restrict origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = VoiceSudokuEngine()

# Pydantic models for request validation
class ProcessRequest(BaseModel):
    command: str = ""

class SpeakRequest(BaseModel):
    text: str = ""

class NewGameRequest(BaseModel):
    difficulty: str = "medium"

@app.post("/api/listen")
async def listen():
    command = engine.listen_command()
    return {"command": command}

@app.post("/api/process")
async def process(request: ProcessRequest):
    processed = engine.process_command(request.command)
    return {"processed": processed}

@app.post("/api/speak")
async def speak(request: SpeakRequest):
    print(request)
    engine.speak(request.text)
    return {"status": "success"}

@app.get("/api/board")
async def get_board():
    current_board = engine.current_board
    original_board = copy.deepcopy(current_board)

    for i in range(9):
        for j in range(9):
            if original_board[i][j] != 0 and (i + j) % 3 == 0:
                original_board[i][j] = 0

    return {
        "board": current_board,
        "original": original_board,
        "difficulty": "medium"
    }

@app.post("/api/new_game")
async def new_game(request: NewGameRequest):
    difficulty = request.difficulty
    engine.game = engine.new_game()
    engine.current_board = engine.current_board

    original_board = copy.deepcopy(engine.current_board)

    return {
        "board": engine.current_board,
        "original": original_board,
        "difficulty": difficulty
    }

# Run the app using `uvicorn`:
# uvicorn app:app --reload --port 5000