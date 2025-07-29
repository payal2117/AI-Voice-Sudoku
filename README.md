# 🎮 AI Voice Sudoku

An innovative voice-controlled Sudoku game designed for accessibility, featuring AI-powered voice recognition, intelligent game assistance, and a competitive leaderboard system. Perfect for visually impaired users, language learners, and anyone who wants to experience Sudoku in a new way.

## 🌟 Key Features

### 🎯 **Voice-First Gameplay**
- **Hands-free Operation**: Complete control through voice commands
- **Natural Language Processing**: AI-powered command interpretation using Google Gemini
- **Text-to-Speech Feedback**: Audio responses for all game interactions
- **Keyboard Shortcuts**: Space bar for quick voice activation

### 🧩 **Intelligent Sudoku Engine**
- **Multiple Difficulty Levels**: Easy, Medium, Hard, Expert
- **Smart Board Generation**: Algorithmically generated puzzles
- **Real-time Validation**: Instant feedback on moves and rule violations
- **AI Hints**: Intelligent suggestions powered by Gemini AI
- **Solution Verification**: Automatic checking and scoring

### 🏆 **Competitive Features**
- **Global Leaderboard**: Track your ranking against other players
- **Points System**: Earn points based on difficulty and performance
- **User Profiles**: Secure authentication and progress tracking
- **Social Competition**: Compare scores with friends and the community

### ♿ **Accessibility Focus**
- **Screen Reader Friendly**: Optimized for assistive technologies
- **Voice Navigation**: Complete site navigation through voice
- **High Contrast Design**: Clear visual elements for better visibility
- **Keyboard Navigation**: Full keyboard accessibility support

## 🏗️ Architecture Overview

### Frontend (Next.js 15)
```
📁 src/app/
├── 🏠 page.js                 # Landing/Login page
├── 🎮 game/page.js             # Main Sudoku game interface
├── 🏆 leaderboard/page.js      # Competitive rankings
├── 📝 signup/page.js           # User registration
└── 📡 api/                     # Backend API routes
    ├── leaderboard/route.js    # Leaderboard data with Redis caching
    ├── signup/route.js         # User registration
    └── updatePoints/route.js   # Score management
```

#### **Technology Stack**
- **Framework**: Next.js 15 with App Router
- **Styling**: TailwindCSS 4 with custom design system
- **UI Components**: Lucide React icons
- **State Management**: React hooks with localStorage
- **API Integration**: GraphQL with Apollo Client
- **Authentication**: JWT-based session management

### Backend Services

#### **GraphQL API Server**
```javascript
// Apollo Server integration with Next.js
const server = new ApolloServer({
  typeDefs,     // Schema definitions
  resolvers,    // Query and mutation handlers
});
```

**Features:**
- Player CRUD operations
- Points management system
- Secure authentication
- Database abstraction layer

#### **Flask AI Engine** (`src/flask/`)
```python
# Core AI service for voice processing
class VoiceSudokuEngine:
    def __init__(self):
        self.recognizer = sr.Recognizer()          # Speech recognition
        self.model = genai.GenerativeModel()       # Gemini AI
        self.game = self._generate_sudoku_board()  # Puzzle engine
```

**Capabilities:**
- **Speech Recognition**: Google Speech-to-Text integration
- **AI Processing**: Gemini 1.5 Flash for command interpretation
- **Sudoku Logic**: Advanced board generation and validation
- **Text-to-Speech**: Audio feedback system
- **Game State Management**: Real-time board tracking

### Database Layer

#### **PostgreSQL Database**
```javascript
// Sequelize ORM with PostgreSQL
const Player = sequelize.define('Player', {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  email: { type: DataTypes.STRING, allowNull: false },
  userName: { type: DataTypes.STRING, allowNull: false, unique: true },
  points: { type: DataTypes.INTEGER, defaultValue: 0 }
});
```

**Schema Design:**
- **Players Table**: User profiles and authentication
- **Points System**: Performance tracking and rankings
- **Secure Storage**: Encrypted passwords and session management

#### **Redis Caching System**
```javascript
// High-performance caching for leaderboard
const client = await getRedisClient();
let players = await client.json.get("players");

if (!players) {
  players = await Player.findAll({ order: [['points', 'DESC']] });
  await client.json.set("players", ".", players);
  await client.expire("players", 10); // 10-second TTL
}
```

**Benefits:**
- **Fast Leaderboard Loading**: Sub-second response times
- **Reduced Database Load**: Intelligent caching strategies
- **Real-time Updates**: Automatic cache invalidation
- **Scalability**: Handle high concurrent user loads

## 🚀 Getting Started

### Prerequisites
```bash
# Required software
Node.js 18+
Python 3.8+
PostgreSQL 12+
Redis 6+
```

### Installation

1. **Clone the Repository**
```bash
git clone https://github.com/Javaboiiii/ai-sudoku-v1.git
cd ai-sudoku-v1
```

2. **Frontend Setup**
```bash
# Install Node.js dependencies
npm install

# Environment configuration
cp .env.example .env.local
```

3. **Backend Setup**
```bash
# Python environment
python -m venv env
source env/bin/activate  # Windows: env\Scripts\activate

# Install Python dependencies
pip install -r requirements.txt
```

4. **Database Configuration**
```bash
# PostgreSQL setup
createdb ai_sudoku
```

5. **Environment Variables**
```env
# Database
DATABASE_URI=postgresql://username:password@localhost:5432/ai_sudoku

# Redis
REDIS_URL=redis://localhost:6379

# AI Services
GOOGLE_API_KEY=your_gemini_api_key
```

### Running the Application

1. **Start Redis Server (Docker)**
```bash
# Start Redis using Docker
docker run -d -p 6379:6379 --name redis-sudoku redis:alpine

# Or if you have Redis installed locally
redis-server
```

2. **Start Flask AI Engine**
```bash
cd src/flask
python app.py
# Runs on http://localhost:5000
```

3. **Start Next.js Frontend**
```bash
npm run dev
# Runs on http://localhost:3000
```

## 🎮 Voice Commands Reference

### **Game Control**
```
"Start new game"                    # Begin fresh puzzle
"Change difficulty to hard"         # Adjust challenge level
"Check solution"                    # Validate current board
"Submit solution"                   # Complete and score game
"Give me a hint"                    # AI-powered assistance
```

### **Board Navigation**
```
"Read board"                        # Entire board state
"Read row 3"                        # Specific row content
"Read column 5"                     # Specific column content
"Read cell row 2 column 4"          # Individual cell value
```

### **Gameplay Actions**
```
"Place 7 in row 3 column 5"        # Add number to cell
"Remove value from row 2 column 1"  # Clear cell content
"What are my points?"               # Check current score
"Show leaderboard"                  # View rankings
```

### **System Navigation**
```
"Go to leaderboard"                 # Navigate to rankings
"Logout"                           # End session
"Explain the rules"                # Sudoku tutorial
```

## 📊 API Endpoints

### **GraphQL Schema**
```graphql
type Player {
  id: Int
  email: String!
  userName: String!
  points: Int
}

type Mutation {
  createPlayer(email: String!, password: String!, username: String!): Player
  addPoints(id: Int!, points: Int!): Player
}

type Query {
  players: [Player]
  player(player: GetPlayer!): Player
}
```

### **REST Endpoints**
```
GET  /api/leaderboard              # Cached player rankings
POST /api/signup                   # User registration
POST /api/updatePoints             # Score management

# Flask AI Service
POST /api/listen                   # Speech recognition
POST /api/process                  # Command processing
POST /api/speak                    # Text-to-speech
GET  /api/board                    # Game state
POST /api/new_game                 # Puzzle generation
POST /api/submit_board             # Solution validation
```

## 🔧 Technical Implementation

### **Voice Processing Pipeline**
1. **Speech Capture**: Browser MediaDevices API
2. **Audio Processing**: Google Speech Recognition
3. **AI Interpretation**: Gemini 1.5 Flash model
4. **Command Execution**: Game state updates
5. **Audio Feedback**: Text-to-speech response

### **Caching Strategy**
- **Redis TTL**: 10-second expiration for leaderboard
- **Database Fallback**: Automatic refresh on cache miss
- **Optimal Performance**: Sub-100ms response times
- **Memory Efficiency**: JSON serialization for complex objects

### **Security Features**
- **JWT Authentication**: Secure session management
- **Password Hashing**: bcrypt encryption
- **SQL Injection Protection**: Parameterized queries
- **CORS Configuration**: Cross-origin request security

## 🎯 Accessibility Features

### **Visual Impairment Support**
- Complete voice control for all functions
- Screen reader optimized HTML structure
- High contrast color schemes
- Large, clear typography

### **Motor Impairment Support**
- Hands-free operation
- Voice-only navigation
- No precise mouse movements required

### **Cognitive Support**
- Clear audio feedback for all actions
- Step-by-step guidance
- Mistake prevention and correction
- Rule explanations on demand

## 🏆 Scoring System

### **Points Calculation**
```python
def calculate_points(difficulty):
    points_map = {
        'easy': 10,
        'medium': 25,
        'hard': 50,
        'expert': 100
    }
    return points_map.get(difficulty, 25)
```

### **Performance Tracking**
- Difficulty-based scoring
- Completion time bonuses
- Accuracy rewards
- Global ranking system

## 🚀 Deployment

### **Production Environment**
```bash
# Build optimized frontend
npm run build
npm start

# Production Flask server
gunicorn --bind 0.0.0.0:5000 app:app

# Database migrations
npm run db:migrate

# Redis optimization (if using local Redis)
redis-cli CONFIG SET maxmemory-policy allkeys-lru

# For Docker Redis container
docker exec redis-sudoku redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

### **Docker Support**
```dockerfile
# Multi-stage build for optimal performance
FROM node:18-alpine AS frontend
FROM python:3.9-alpine AS backend
FROM redis:6-alpine AS cache

# Redis container for caching
docker run -d -p 6379:6379 --name redis-sudoku redis:alpine
```

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### **Development Workflow**
1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Google Gemini AI** for natural language processing
- **Accessibility Community** for feedback and testing
- **Open Source Community** for foundational libraries
- **Beta Testers** for invaluable user experience insights

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/Javaboiiii/ai-sudoku-v1/issues)
- **Discussions**: [GitHub Discussions](https://github.com/Javaboiiii/ai-sudoku-v1/discussions)
- **Email**: support@ai-voice-sudoku.com

---

<div align="center">

**🎮 Play Smart • 🗣️ Speak Easy • ♿ Access for All**

[🚀 Try it Live](https://ai-voice-sudoku.vercel.app) | [📖 Documentation](https://docs.ai-voice-sudoku.com) | [🏆 Leaderboard](https://ai-voice-sudoku.vercel.app/leaderboard)

</div>
