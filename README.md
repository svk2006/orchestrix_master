# 🚀 Orchestrix - Multi-Agent Research Intelligence Platform

A production-ready prototype of a multi-agent research intelligence system using **LangGraph**, **local Mistral LLM**, **React**, and **Semantic Scholar API**.

## 📋 Quick Start

### Prerequisites
- **Python 3.10+**
- **Node.js 16+**
- **Ollama** (for local Mistral LLM)
- **Git**

### 1️⃣ Setup Backend

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv agent
source agent/bin/activate  # On Windows: agent\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
# Edit .env file with your settings (Mistral base URL, etc.)
cat > .env << EOF
MISTRAL_BASE_URL=http://localhost:11434
MISTRAL_MODEL=mistral
EOF

# Test Mistral configuration
python check_mistral.py

# Start backend
python main.py
```

Backend runs at: `http://localhost:8000`  
API Docs at: `http://localhost:8000/docs`

### 2️⃣ Setup Frontend

```bash
# In a new terminal, navigate to frontend
cd frontend

# Install dependencies
npm install

# Start development server
npm start
```

Frontend runs at: `http://localhost:3000`

### 3️⃣ Start Ollama (Local LLM)

```bash
# In another terminal
ollama serve
```

Ollama runs at: `http://localhost:11434`

## 🏗️ Architecture

### Backend (Python 3.10+ / FastAPI)

**Multi-Agent Orchestration with LangGraph:**

```
Supervisor Agent (Router via local Mistral)
    ↓
Discovery Agent (Semantic Scholar API)
    ↓
Analysis Agent (Trends + Keywords via Mistral)
    ↓
Citation Agent (APA formatting via PyBTeX)
    ↓
Synthesis Agent (Socratic analysis + Contradiction detection via Mistral)
```

**Components:**
- `main.py` - FastAPI app and core LangGraph workflow
- `agents/` - Modular agent implementations
  - `discovery_agent.py` - Semantic Scholar integration
  - `analysis_agent.py` - Statistical + semantic analysis
  - `citation_agent.py` - Deterministic APA formatting
  - `synthesis_agent.py` - Socratic reasoning + contradiction detection

**Database:**
- SQLite for session management and execution logs
- Tables: `sessions`, `execution_logs`

### Frontend (React 19 / Tailwind CSS)

**Split-Screen Dashboard:**
- **Left Panel**: Research input, synthesis report, APA citations
- **Right Panel Top**: Interactive charts (Papers over time, Top keywords)
- **Right Panel Bottom**: Execution Trace Log (real-time agent steps)
- **Top Banner**: Conflict Alert (when contradictions detected)

**Components:**
- `App.js` - Main container and state management
- `components/ResearchSearch.js` - Query input interface
- `components/SynthesisPanel.js` - Synthesis output with conflict badge
- `components/CitationsPanel.js` - APA citations with copy-to-clipboard
- `components/AnalysisChart.js` - react-chartjs-2 visualization
- `components/ExecutionTraceLog.js` - Timeline of agent execution
- `components/ConflictAlert.js` - Red warning banner for contradictions

## 📚 API Endpoints

### `POST /api/research`
**Submit a research query.**

**Request:**
```json
{
  "query": "machine learning optimization techniques"
}
```

**Response:**
```json
{
  "session_id": "abc-123-def",
  "synthesis_report": "...",
  "citations": "1. Title (2021)...",
  "analysis_data": {
    "papers_per_year": {"2020": 5, "2021": 8},
    "top_keywords": ["optimization", "learning", "neural"],
    "citation_trends": {...},
    "thematic_summary": "..."
  },
  "contradictions_detected": true/false,
  "execution_log": [
    {
      "step": "Supervisor routing query...",
      "status": "completed",
      "timestamp": "2026-04-06T10:30:45"
    },
    ...
  ]
}
```

### `GET /api/sessions/{session_id}`
**Retrieve a previous research session.**

### `GET /api/health`
**Health check.**

## 🔧 Configuration

### Backend Environment (.env)

```env
# Local Mistral configuration
MISTRAL_BASE_URL=http://localhost:11434
MISTRAL_MODEL=mistral
```

**Optional Mistral variants:**
- `mistral` - 7B (default, ~4GB)
- `mistral:8x7b` - Mixtral 8x7B (~45GB)
- `llama2` - Llama 2 7B (~4GB)
- `neural-chat` - Smaller, faster (~5GB)
- `orca2` - Good for reasoning (~4GB)

### Frontend Configuration

Frontend connects to backend at `http://localhost:8000`.  
To change, edit `src/App.js`:
```javascript
const API_BASE_URL = 'http://your-backend-url:8000/api';
```

## 🎯 Example Usage

1. **Start all services** (3 terminals):
   ```bash
   Terminal 1: ollama serve
   Terminal 2: cd backend && python main.py
   Terminal 3: cd frontend && npm start
   ```

2. **Open frontend**: `http://localhost:3000`

3. **Submit a research query**:
   ```
   "quantum computing applications in cryptography"
   ```

4. **See the magic**:
   - Execution trace updates in real-time
   - Charts populate with paper trends
   - Synthesis report identifies contradictions
   - APA citations ready to copy

## 🗄️ Database Schema

### sessions table
```sql
CREATE TABLE sessions (
    session_id TEXT PRIMARY KEY,
    user_query TEXT,
    retrieved_papers TEXT,  -- JSON
    analysis_data TEXT,     -- JSON
    citations TEXT,
    synthesis_report TEXT,
    created_at TIMESTAMP,
    updated_at TIMESTAMP
)
```

### execution_logs table
```sql
CREATE TABLE execution_logs (
    log_id INTEGER PRIMARY KEY,
    session_id TEXT,
    step TEXT,
    status TEXT,
    timestamp TIMESTAMP
)
```

## 🚨 Troubleshooting

### Backend won't start
```
Error: ModuleNotFoundError: No module named 'langchain_community'
```
**Solution:**
```bash
pip install -r requirements.txt
```

### "Cannot connect to Ollama"
```
Error: Connection refused at http://localhost:11434
```
**Solution:** Start Ollama in another terminal:
```bash
ollama serve
```

### "Model not found"
```
Error: Model 'mistral' not found
```
**Solution:**
```bash
ollama pull mistral
```

### Frontend shows "Submit a query..."
**Expected.** The page loads empty until you submit a query.

### API returns empty results
**Possible causes:**
- Semantic Scholar API is temporarily down
- Query returned no results
- Check `http://localhost:8000/docs` for error details

## 📊 Performance Notes

- **First inference**: ~10-15 sec (model warm-up)
- **Subsequent inferences**: ~3-8 sec per agent
- **Full pipeline**: ~30-60 sec (5 agents × 5-10 sec each)
- **Memory**: ~4-8GB (Mistral 7B)

**For faster inference:**
- Use a GPU (NVIDIA CUDA, AMD ROCm, Apple Metal auto-detect)
- Use a smaller model (`neural-chat`)
- Reduce paper count in Analysis/Synthesis agents

## 🏆 Features

✅ **Multi-agent orchestration** with LangGraph  
✅ **Local LLM support** (Ollama + Mistral)  
✅ **Real-time execution trace** - See agents working  
✅ **Contradiction detection** - Identifies conflicting papers  
✅ **Interactive charts** - Trends and keyword analysis  
✅ **APA citations** - Deterministic formatting  
✅ **Session persistence** - SQLite memory  
✅ **Beautiful UI** - Tailwind CSS + React  
✅ **RESTful API** - FastAPI with OpenAPI docs  

## 📝 Project Structure

```
orchestrix/
├── backend/
│   ├── main.py                 # FastAPI app + LangGraph workflow
│   ├── agents/                 # Modular agents
│   │   ├── __init__.py
│   │   ├── analysis_agent.py
│   │   ├── citation_agent.py
│   │   ├── synthesis_agent.py
│   ├── requirements.txt        # Python dependencies
│   ├── MISTRAL_SETUP.md       # Ollama setup guide
│   ├── check_mistral.py       # Configuration checker
│   ├── debug_env.py           # Environment debugger
│   └── orchestrix.db          # SQLite database (auto-created)
│
├── frontend/
│   ├── src/
│   │   ├── App.js             # Main component
│   │   ├── App.css            # Tailwind styles
│   │   ├── components/        # React components
│   │   │   ├── ResearchSearch.js
│   │   │   ├── SynthesisPanel.js
│   │   │   ├── CitationsPanel.js
│   │   │   ├── AnalysisChart.js
│   │   │   ├── ExecutionTraceLog.js
│   │   │   └── ConflictAlert.js
│   ├── package.json           # Node dependencies
│   └── public/
│
└── README.md                   # This file
```

## 🤝 Contributing

This is a prototype. Improvements welcome:
- [ ] Add more paper sources (ArXiv, PubMed)
- [ ] Support more LLMs (GPT-4, Claude)
- [ ] Improve JSON parsing reliability
- [ ] Add user authentication
- [ ] Deploy to production (Docker, Cloud)
- [ ] Add testing suite

## 📄 License

MIT

## 🎓 Built With

- **LangGraph** - Multi-agent orchestration
- **Mistral** - Local LLM (via Ollama)
- **FastAPI** - Modern Python web framework
- **React 19** - Modern UI framework
- **Tailwind CSS** - Utility-first styling
- **SQLite** - Lightweight database
- **Semantic Scholar API** - Paper discovery

---

**Status**: ✅ Production-ready prototype

For questions or updates, check the architecture documentation or API docs at `http://localhost:8000/docs`.
